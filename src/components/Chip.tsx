import s from "./Chip.module.css";

type Props = { label: string; selected?: boolean; onClick?: () => void };

export function Chip({ label, selected, onClick }: Props) {
  return (
    <button type="button" aria-pressed={selected} className={[s.chip, selected && s.selected].filter(Boolean).join(" ")} onClick={onClick}>
      {label}
    </button>
  );
}
