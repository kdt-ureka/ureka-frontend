import { Fragment } from 'react';
import { StepDot } from '@/components/atoms/StepDot';
import { cx } from '@/lib/cx';
import styles from './Stepper.module.css';

export interface StepperProps {
  /** 1부터 시작. steps보다 크면 전 단계 완료 */
  current: number;
  steps?: number;
}

export function Stepper({ current, steps = 3 }: StepperProps) {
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
