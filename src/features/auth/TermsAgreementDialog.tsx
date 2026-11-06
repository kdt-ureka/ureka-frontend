import { useQuery } from '@tanstack/react-query';
import type { Term } from '@/app/api/contract';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { CheckboxField } from '@/components/molecules/CheckboxField';
import { AgreementAll } from '@/components/organisms/AgreementAll';
import { Dialog } from '@/components/organisms/Dialog';
import { LoadError } from '@/features/shared/LoadError';
import { termsQuery } from './api';
import styles from './Terms.module.css';

/** 본문 주소가 있으면 새 창으로 열고, 없으면 받은 본문을 펼쳐 보여 준다 */
function TermBody({ term, label }: { term: Term; label: string }) {
  if (term.contentUrl) {
    return (
      <a className={styles.summary} href={term.contentUrl} target="_blank" rel="noreferrer">
        {label}
      </a>
    );
  }
  return (
    <details>
      <summary className={styles.summary}>{label}</summary>
      <p className={styles.body}>{term.body}</p>
    </details>
  );
}

export interface TermsAgreementDialogProps {
  open: boolean;
  agreed: Record<string, boolean>;
  onChange: (agreed: Record<string, boolean>) => void;
  onClose: () => void;
}

export function TermsAgreementDialog({ open, agreed, onChange, onClose }: TermsAgreementDialogProps) {
  const terms = useQuery({ ...termsQuery, enabled: open });
  const items = terms.data ?? [];
  const allAgreed = items.length > 0 && items.every((term) => agreed[term.termId]);

  return (
    <Dialog open={open} title="약관 동의" onClose={onClose}>
      {terms.isPending && <StateView kind="loading" />}
      {terms.isError && <LoadError error={terms.error} onRetry={() => void terms.refetch()} />}
      {terms.data && (
        <>
          <AgreementAll
            checked={allAgreed}
            onCheckedChange={(checked) => onChange(Object.fromEntries(items.map((term) => [term.termId, checked])))}
          />
          {items.map((term) => (
            <div key={term.termId} className={styles.term}>
              <CheckboxField
                label={`${term.title} (${term.required ? '필수' : '선택'})`}
                checked={Boolean(agreed[term.termId])}
                onCheckedChange={(checked) => onChange({ ...agreed, [term.termId]: checked })}
              />
              <TermBody term={term} label="내용 보기" />
            </div>
          ))}
        </>
      )}
      <Button onClick={onClose}>동의하고 닫기</Button>
    </Dialog>
  );
}

export interface TermsViewDialogProps {
  open: boolean;
  onClose: () => void;
}

/** 가입 후 현재 약관을 다시 확인하는 팝업 */
export function TermsViewDialog({ open, onClose }: TermsViewDialogProps) {
  const terms = useQuery({ ...termsQuery, enabled: open });
  return (
    <Dialog open={open} title="약관" onClose={onClose}>
      {terms.isPending && <StateView kind="loading" />}
      {terms.isError && <LoadError error={terms.error} onRetry={() => void terms.refetch()} />}
      {terms.data?.map((term) => (
        <div key={term.termId} className={styles.term}>
          <TermBody term={term} label={term.title} />
        </div>
      ))}
      <Button variant="secondary" onClick={onClose}>
        닫기
      </Button>
    </Dialog>
  );
}
