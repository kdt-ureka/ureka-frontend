import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import styles from './QuotaBanner.module.css';

export interface QuotaBannerProps {
  title?: string;
  description?: string;
  /** 비우면 버튼을 숨긴다 (회원은 가입 유도가 필요 없다) */
  actionLabel?: string;
  onAction?: () => void;
  /** 넘기면 오른쪽 위 닫기 버튼을 보여준다 */
  onClose?: () => void;
}

/** Figma의 Banner · 질문 횟수 소진 (7:3406). 질문 가능 횟수 0회일 때 입력창 위에 뜨는 배너 */
export function QuotaBanner({
  title = '질문 가능 횟수가 모두 끝났어요',
  description = '질문을 계속 하려면 회원가입이 필요해요. 유레카 회원이 되면 30번의 질문을 더 할 수 있어요!',
  actionLabel = '회원가입하기',
  onAction,
  onClose,
}: QuotaBannerProps) {
  return (
    <section className={styles.banner} aria-label="질문 횟수 안내">
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actionLabel && (
        // Figma 버튼은 brand/soft 배경 + brand/primary 글자다. 디자인시스템 Button에 이 Type이 없어 이 배너 안에서만 덮어쓴다
        <Button size="l" trailingIcon="arrow-right" className={styles.action} onClick={onAction}>
          {actionLabel}
        </Button>
      )}
      {onClose && <IconButton icon="close" label="배너 닫기" size="s" className={styles.close} onClick={onClose} />}
    </section>
  );
}
