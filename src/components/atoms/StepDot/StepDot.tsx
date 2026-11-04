import { cx } from '@/lib/cx';
import { Icon } from '../Icon';
import { VisuallyHidden } from '../VisuallyHidden';
import styles from './StepDot.module.css';

export interface StepDotProps {
  number: number;
  state?: 'done' | 'current' | 'upcoming';
  className?: string;
}

export function StepDot({ number, state = 'upcoming', className }: StepDotProps) {
  return (
    <span aria-current={state === 'current' ? 'step' : undefined} className={cx(styles.dot, styles[state], className)}>
      {state === 'done' ? (
        <>
          <Icon name="check" size="s" />
          <VisuallyHidden>{number}단계 완료</VisuallyHidden>
        </>
      ) : (
        number
      )}
    </span>
  );
}
