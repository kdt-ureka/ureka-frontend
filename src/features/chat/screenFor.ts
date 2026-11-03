import type { ChatState } from "./useRecommendStream";

// 응답 종류 → 화면 (2번 · 3번 담당이 같이 맞춤, docs/화면-담당.md 3절)
export type Screen =
  | "input" | "waiting" | "result-3" | "result-2" | "result-1"
  | "zero" | "out-of-scope" | "error";

export function screenFor(s: ChatState): Screen {
  switch (s.status) {
    case "idle": return "input";
    case "waiting": case "streaming": return "waiting";
    case "error": return "error";
    case "result": {
      const d = s.data;
      if (d.intent === "out_of_scope") return "out-of-scope";
      if (d.picks.length === 0) return "zero";
      return (`result-${d.picks.length}`) as Screen;
    }
  }
}
