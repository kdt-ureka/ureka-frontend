// 추천 응답 형태 — 가정(팀 API 명세 v0.0.2 + 우리 검토 v0.4 제안). API 재협의 후 맞춘다.
// SSE 순서: accepted → delta(페르소나 한 줄 글자) → result(1번) → done / 실패 시 error

export type Evidence = "overview" | "tags" | "situations" | "genres" | "runtime" | "cast";

export type Pick = {
  movieId: string;
  title: string;
  year: number;
  posterUrl: string | null;
  runtime: number | null;
  otts: string[];          // 볼 수 있는 OTT (서버가 DB에서 채움)
  slot: "relevance" | "famous";
  reason: string;          // 카드 "AI 추천 근거" 칸
  evidence: Evidence[];    // 근거 이름: 줄거리 · 태그 · 추천 상황 …
};

export type RecommendResult = {
  intent: "recommend" | "refine" | "clarify" | "title_search" | "out_of_scope";
  picks: Pick[];                 // 0~3편
  notice: string | null;         // 덜 맞을 때 안내 (M2 등)
  suggestedGenres: string[];     // 0편일 때 다른 장르 칩 3개 (D40, API 칸 추가 요청 중)
  fixedMessage: string | null;   // M1 · M3 · M4 등 고정 문구
};

export type StreamEvent =
  | { type: "accepted" }
  | { type: "delta"; text: string }
  | { type: "result"; data: RecommendResult }
  | { type: "done" }
  | { type: "error"; code: string; message: string };

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  overview: "줄거리", tags: "작품 태그", situations: "추천 상황", genres: "장르", runtime: "러닝타임", cast: "출연",
};
