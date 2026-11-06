import { TextLink } from '@/components/atoms/TextLink';
import { CheckboxField, type CheckboxFieldProps } from '../CheckboxField';
import styles from './AgreementItem.module.css';

export interface AgreementItemProps extends CheckboxFieldProps {
  linkLabel?: string;
  linkHref?: string;
}

export function AgreementItem({ linkLabel, linkHref, ...rest }: AgreementItemProps) {
  return (
    <div className={styles.item}>
      <CheckboxField {...rest} />
      {linkLabel && linkHref && <TextLink href={linkHref}>{linkLabel}</TextLink>}
    </div>
  );
}
