import styles from './FieldRow.module.css';

export interface FieldRowProps {
  label: string;
  value: string;
}

/** Figma의 Field Row. 상세 패널·장애 상세의 라벨-값 한 줄 */
export function FieldRow({ label, value }: FieldRowProps) {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
    </div>
  );
}
