import { useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { Chip } from "../../components/Chip";
import { setDraft, toggle, usePersonaDraft } from "../../features/persona/usePersonaDraft";
import { ERAS, GENRES, OTTS } from "../../features/persona/options";

// REC_SETUP-005 선택 전 / 선택 후 · 담당: 1 · 온보딩 · TODO: Figma 디자인대로 구현
export function SetupEra() {
  const nav = useNavigate();
  const d = usePersonaDraft();
  void ERAS; void GENRES; void OTTS; void d; void toggle; void setDraft; void Chip;
  return (
    <div>
      <h1>좋아하는 시기를 골라 주세요</h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {ERAS.map((o) => {
          const v = o.id; return <Chip key={v} label={o.label} selected={d.eras.includes(v)} onClick={() => setDraft({ eras: toggle(d.eras, v) })} />;
        })}
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 24 }}>
        <Button variant="secondary" onClick={() => nav("/setup/genre")}>이전</Button><Button onClick={() => nav("/setup/done")}>다음</Button>
      </div>
    </div>
  );
}
