import { useState } from "react";
import { Button } from "../../components/Button";
import { Chip } from "../../components/Chip";
import { EVIDENCE_LABEL } from "../../api/types";
import type { Scenario } from "../../api/recommend";
import { useRecommendStream } from "../../features/chat/useRecommendStream";
import { screenFor } from "../../features/chat/screenFor";
import s from "./ChatPage.module.css";

const SCENARIOS: Scenario[] = ["ok-3", "ok-2", "ok-1", "zero", "out-of-scope", "not-movie", "error"];
const FOLLOW_UPS = ["다른 3개 보기", "더 짧은 걸로", "더 웃긴 걸로", "같이 볼 거로 바꾸기", "이미 본 거예요"];

// REC-001 · 002 입력 / REC-004 기다리는 중 / REC-006 이어 묻기 → 담당 2
// REC-005 결과 · 1편 · 2편 / REC-007 OTT 고르기 → 담당 3
// 0편 · 관계없는 요청 · 콘텐츠 실패 → 담당 2
export function ChatPage() {
  const { state, ask } = useRecommendStream();
  const [q, setQ] = useState("");
  const [scenario, setScenario] = useState<Scenario>("ok-3");
  const screen = screenFor(state);

  return (
    <div className={s.root}>
      <div className={s.devbar}>
        mock 시나리오:
        {SCENARIOS.map((sc) => <Chip key={sc} label={sc} selected={sc === scenario} onClick={() => setScenario(sc)} />)}
      </div>

      <div className={s.body} data-screen={screen}>
        {state.status === "waiting" && <p>찾는 중이에요…</p>}
        {(state.status === "streaming" || state.status === "result") && <p className={s.line}>{state.line}</p>}

        {state.status === "result" && state.data.fixedMessage && <p>{state.data.fixedMessage}</p>}
        {state.status === "result" && state.data.suggestedGenres.length > 0 && (
          <div className={s.row}>{state.data.suggestedGenres.map((g) => <Chip key={g} label={g} onClick={() => ask(g)} />)}</div>
        )}
        {state.status === "result" && state.data.picks.length > 0 && (
          <>
            <div className={s.cards}>
              {state.data.picks.map((p) => (
                <article key={p.movieId} className={s.card}>
                  <strong>{p.title}</strong> <span>({p.year})</span>
                  <p className={s.evidence}>AI 추천 근거 · {p.evidence.map((e) => EVIDENCE_LABEL[e]).join(" · ")}</p>
                  <p>{p.reason}</p>
                </article>
              ))}
            </div>
            {state.data.notice && <p>{state.data.notice}</p>}
            <p className={s.source}>TMDB / JustWatch 데이터 기반으로 제공됩니다</p>
            <div className={s.row}>{FOLLOW_UPS.map((f) => <Chip key={f} label={f} onClick={() => ask(f, scenario)} />)}</div>
          </>
        )}
        {state.status === "error" && <p>{state.message}</p>}
      </div>

      <form className={s.input} onSubmit={(e) => { e.preventDefault(); if (q.trim()) ask(q, scenario); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="지금 기분이나 상황을 말해 주세요" />
        <Button type="submit">보내기</Button>
      </form>
      <p className={s.disclaimer}>AI 페르소나는 인물 등에 관한 정보 제공 시 실수를 할 수 있습니다</p>
    </div>
  );
}
