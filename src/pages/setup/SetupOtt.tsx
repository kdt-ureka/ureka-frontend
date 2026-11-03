import { useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { Chip } from "../../components/Chip";
import { setDraft, toggle, usePersonaDraft } from "../../features/persona/usePersonaDraft";
import { ERAS, GENRES, OTTS } from "../../features/persona/options";

// REC_SETUP-001 선택 전 / 선택 후 · 담당: 1 · 온보딩 · TODO: Figma 디자인대로 구현
export function SetupOtt() {
  const nav = useNavigate();
  const d = usePersonaDraft();
  void ERAS; void GENRES; void OTTS; void d; void toggle; void setDraft; void Chip;
  return (
    <div>
      <h1>이용 중인 OTT를 골라 주세요</h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {OTTS.map((o) => {
          const v = o.id; return <Chip key={v} label={o.label} selected={d.otts.includes(v)} onClick={() => setDraft({ otts: toggle(d.otts, v) })} />;
        })}
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 24 }}>
        <Button onClick={() => nav("/setup/genre")}>다음</Button>
      </div>
    </div>
  );
}
