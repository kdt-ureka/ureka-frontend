import { Checkbox } from '@/components/atoms/Checkbox';
import styles from './AgreementAll.module.css';

export interface AgreementAllProps {
  title?: string;
  description?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** Figma Agreement All (7:3387). 약관 전체 동의 행 */
export function AgreementAll({
  title = '전체 약관 동의',
  description = '선택 항목에 대한 동의 포함',
  checked = false,
  onCheckedChange,
}: AgreementAllProps) {
  return (
    <label className={styles.all}>
      <Checkbox checked={checked} onCheckedChange={onCheckedChange} />
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{description}</span>
      </span>
    </label>
  );
}
