import type { ButtonHTMLAttributes } from 'react';
import { OttLogo, ottName, type OttService } from '@/components/atoms/OttLogo';
import { cx } from '@/lib/cx';
import styles from './OttLinkRow.module.css';

export interface OttLinkRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  service: OttService;
  /** 화면에 보일 서비스 이름. 없으면 OTT 표준 이름 */
  serviceName?: string;
  /** Figma State=Hover 모양을 고정해서 보여준다 (스토리용) */
  highlighted?: boolean;
}

/** Figma의 OTT Link Row (7:2995) · State = Default / Hover. 누르면 해당 OTT로 이동한다 */
export function OttLinkRow({ service, serviceName, highlighted = false, className, type = 'button', ...rest }: OttLinkRowProps) {
  return (
    <button {...rest} type={type} className={cx(styles.row, highlighted && styles.highlighted, className)}>
      <OttLogo service={service} size="l" decorative className={styles.logo} />
      <span className={styles.label}>
        <span className={styles.name}>{serviceName ?? ottName(service)}</span>
        <span className={styles.suffix}>에서 보기</span>
      </span>
    </button>
  );
}
