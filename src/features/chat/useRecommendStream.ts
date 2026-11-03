import { useCallback, useRef, useState } from "react";
import { streamRecommend, type Scenario } from "../../api/recommend";
import type { RecommendResult } from "../../api/types";

// 채팅 상태 기계 · 담당: 3 · 결과 · 스트리밍
// idle → waiting(REC-004) → streaming(페르소나 한 줄) → result(REC-005 · 응답별 화면) | error
export type ChatState =
  | { status: "idle" }
  | { status: "waiting" }
  | { status: "streaming"; line: string }
  | { status: "result"; line: string; data: RecommendResult }
  | { status: "error"; message: string };

const TIMEOUT_MS = 10_000; // 시간 초과 10초 (PD 합의)

export function useRecommendStream() {
  const [state, setState] = useState<ChatState>({ status: "idle" });
  const runId = useRef(0);

  const ask = useCallback(async (question: string, scenario?: Scenario) => {
    const id = ++runId.current;
    setState({ status: "waiting" });
    let line = "";
    const timer = setTimeout(() => {
      if (runId.current === id) setState({ status: "error", message: "잠시 문제가 생겼어요. 다시 시도해 주세요." });
    }, TIMEOUT_MS);
    try {
      for await (const ev of streamRecommend(question, scenario)) {
        if (runId.current !== id) return;
        if (ev.type === "delta") { line += ev.text; setState({ status: "streaming", line }); }
        if (ev.type === "result") setState({ status: "result", line, data: ev.data });
        if (ev.type === "error") setState({ status: "error", message: ev.message });
      }
    } finally {
      clearTimeout(timer);
    }
  }, []);

  return { state, ask };
}
