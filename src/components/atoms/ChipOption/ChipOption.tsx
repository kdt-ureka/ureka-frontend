import { cx } from '@/lib/cx';
import { Chip, type ChipProps } from '../Chip';
import chipStyles from '../Chip/Chip.module.css';

export interface ChipOptionProps extends Omit<ChipProps, 'ott' | 'state' | 'showCheck'> {
  /** Figma State. Disabled는 `disabled` 속성으로 표현한다 */
  state?: 'default' | 'active';
}

/** Figma Chip / Option (7:2013). 여러 값을 고르는 옵션 칩. Chip과 같고 모서리만 radius/md다 */
export function ChipOption({ state = 'default', className, ...rest }: ChipOptionProps) {
  return <Chip {...rest} state={state} className={cx(chipStyles.option, className)} />;
}
