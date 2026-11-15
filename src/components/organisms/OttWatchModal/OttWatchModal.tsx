import type { OttService } from '@/components/atoms/OttLogo';
import { OttLinkRow } from '@/components/molecules/OttLinkRow';
import { Dialog } from '../Dialog';
import styles from './OttWatchModal.module.css';

export interface OttWatchOption {
  /** 시청처 식별값 (예: ottProviderId) */
  id: string;
  service: OttService;
  /** 화면에 보일 이름. 없으면 OTT 표준 이름 */
  name?: string;
}

export interface OttWatchModalProps {
  open: boolean;
  options: OttWatchOption[];
  onSelect: (id: string) => void;
  onClose: () => void;
  title?: string;
  /** 이동 준비 중이면 행을 누를 수 없다 */
  busy?: boolean;
  /** Figma Row Hover 모양을 고정해서 보여줄 행 (스토리용) */
  highlightedId?: string;
}

/** Figma의 Modal · OTT 보러 가기 (7:3479). Dialog 위에 OTT Link Row를 쌓는다 */
export function OttWatchModal({
  open,
  options,
  onSelect,
  onClose,
  title = 'OTT 보러 가기',
  busy = false,
  highlightedId,
}: OttWatchModalProps) {
  return (
    <Dialog open={open} title={title} onClose={onClose} className={styles.modal}>
      <div className={styles.rows}>
        {options.map((option) => (
          <OttLinkRow
            key={option.id}
            service={option.service}
            serviceName={option.name}
            highlighted={option.id === highlightedId}
            disabled={busy}
            onClick={() => onSelect(option.id)}
          />
        ))}
      </div>
      <button type="button" className={styles.close} onClick={onClose}>
        닫기
      </button>
    </Dialog>
  );
}
