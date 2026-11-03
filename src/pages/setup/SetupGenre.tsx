import { useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { Chip } from "../../components/Chip";
import { setDraft, toggle, usePersonaDraft } from "../../features/persona/usePersonaDraft";
import { ERAS, GENRES, OTTS } from "../../features/persona/options";

// REC_SETUP-002 선택 전 / 선택 전(아코디언) / 선택 후 · 담당: 1 · 온보딩 · TODO: Figma 디자인대로 구현
export function SetupGenre() {
  const nav = useNavigate();
  const d = usePersonaDraft();
  void ERAS; void GENRES; void OTTS; void d; void toggle; void setDraft; void Chip;
  return (
    <div>
      <h1>좋아하는 장르를 골라 주세요</h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {GENRES.map((o) => {
          const v = o; return <Chip key={v} label={o} selected={d.genres.includes(v)} onClick={() => setDraft({ genres: toggle(d.genres, v) })} />;
        })}
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 24 }}>
        <Button variant="secondary" onClick={() => nav("/setup/ott")}>이전</Button><Button onClick={() => nav("/setup/era")}>다음</Button>
      </div>
    </div>
  );
}
