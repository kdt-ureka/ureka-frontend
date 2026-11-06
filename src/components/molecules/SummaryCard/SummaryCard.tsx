import styles from './SummaryCard.module.css';

export interface SummaryCardProps {
  label: string;
  value: string;
  sub?: string;
}

export function SummaryCard({ label, value, sub }: SummaryCardProps) {
  return (
    <div className={styles.card}>
      <span className={styles.label}>{label}</span>
      <strong className={styles.value}>{value}</strong>
      {sub && <span className={styles.sub}>{sub}</span>}
    </div>
  );
}
