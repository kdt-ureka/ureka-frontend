import { Fragment } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { StepDot } from '@/components/atoms/StepDot';
import { cx } from '@/lib/cx';
import styles from './Stepper.module.css';

export interface StepperProps {
  /** 1부터 시작. steps보다 크면 전 단계 완료(Figma Current=Done) */
  current: number;
  steps?: number;
  /** Figma Current=Complete. 단계를 모두 마친 화면에서 점 대신 완료 배지를 보여 준다 */
  complete?: boolean;
  completeLabel?: string;
}

/** Figma Stepper (7:3277). 점 사이 연결선은 폭에 맞춰 늘어난다 */
export function Stepper({ current, steps = 3, complete = false, completeLabel = '모든 단계 완료' }: StepperProps) {
  if (complete) {
    return (
      <div className={cx(styles.stepper, styles.complete)}>
        <p className={styles.completeBadge}>
          {completeLabel}
          <Icon name="check" size="m" />
        </p>
      </div>
    );
  }
  const numbers = Array.from({ length: steps }, (_, index) => index + 1);
  return (
    <ol aria-label="진행 단계" className={styles.stepper}>
      {numbers.map((number) => (
        <Fragment key={number}>
          {number > 1 && <li aria-hidden="true" className={cx(styles.line, number <= current && styles.lineDone)} />}
          <li>
            <StepDot number={number} state={number < current ? 'done' : number === current ? 'current' : 'upcoming'} />
          </li>
        </Fragment>
      ))}
    </ol>
  );
}
