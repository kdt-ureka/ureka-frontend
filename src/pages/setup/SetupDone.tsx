import { useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { Chip } from "../../components/Chip";
import { setDraft, toggle, usePersonaDraft } from "../../features/persona/usePersonaDraft";
import { ERAS, GENRES, OTTS } from "../../features/persona/options";

// REC_SETUP-006 (완료 모달) · 담당: 1 · 온보딩 · TODO: Figma 디자인대로 구현
export function SetupDone() {
  const nav = useNavigate();
  const d = usePersonaDraft();
  void ERAS; void GENRES; void OTTS; void d; void toggle; void setDraft; void Chip;
  return (
    <div>
      <h1>나만의 AI 페르소나 이름을 지어 주세요</h1>
      <input aria-label="페르소나 이름" value={d.name} onChange={(e) => setDraft({ name: e.target.value })} />
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 24 }}>
        <Button variant="secondary" onClick={() => nav("/setup/era")}>이전</Button><Button onClick={() => nav("/chat")}>다음</Button>
      </div>
    </div>
  );
}
