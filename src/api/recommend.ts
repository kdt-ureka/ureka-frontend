import type { RecommendResult, StreamEvent } from "./types";

// VITE_API_BASE_URL 이 비어 있으면 mock 스트림, 있으면 실제 SSE(POST) 호출.
// 로컬: VITE_API_BASE_URL=http://localhost:8000 → recommender 를 직접 부름 (운영에서는 백엔드 주소).
const API_BASE = import.meta.env.VITE_API_BASE_URL as string | undefined;

const mocks = import.meta.glob<{ default: unknown }>("./mock/*.json", { eager: true });
export type Scenario = "ok-3" | "ok-2" | "ok-1" | "zero" | "out-of-scope" | "not-movie" | "error";

export type Persona = { otts: string[]; genres: string[]; eras: string[] };

const PERSONA_LINE = "오늘 같은 날엔 이런 작품 어때요?";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function streamRecommend(question: string, scenario: Scenario = "ok-3", persona?: Persona): AsyncGenerator<StreamEvent> {
  return API_BASE ? streamFromServer(question, scenario, persona) : streamFromMock(scenario);
}

async function* streamFromMock(scenario: Scenario): AsyncGenerator<StreamEvent> {
  yield { type: "accepted" };
  await sleep(600);
  if (scenario === "error") {
    const e = mocks["./mock/error.json"].default as { code: string; message: string };
    yield { type: "error", ...e };
    return;
  }
  for (const ch of PERSONA_LINE) { yield { type: "delta", text: ch }; await sleep(30); }
  yield { type: "result", data: mocks[`./mock/${scenario}.json`].default as RecommendResult };
  yield { type: "done" };
}

// SSE 는 POST 라 EventSource 를 못 쓰고 fetch 스트림을 직접 읽는다. 한 이벤트 = "data: {json}\n\n"
async function* streamFromServer(question: string, scenario: Scenario, persona?: Persona): AsyncGenerator<StreamEvent> {
  const res = await fetch(`${API_BASE}/internal/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, scenario, persona }),
  });
  if (!res.ok || !res.body) {
    yield { type: "error", code: `HTTP_${res.status}`, message: "잠시 문제가 생겼어요. 다시 시도해 주세요." };
    return;
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buf += value;
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const data = chunk.split("\n").filter((l) => l.startsWith("data: ")).map((l) => l.slice(6)).join("\n");
      if (data) yield JSON.parse(data) as StreamEvent;
    }
  }
}
