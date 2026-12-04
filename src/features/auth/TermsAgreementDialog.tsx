import { useState } from 'react';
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

interface SignupTermsProps {
  agreed: Record<string, boolean>;
  onChange: (agreed: Record<string, boolean>) => void;
}

export function SignupTerms({ agreed, onChange }: SignupTermsProps) {
  const terms = useQuery(termsQuery);
  const [viewingTermId, setViewingTermId] = useState<string>();
  const items = terms.data ?? [];
  const viewing = items.find((term) => term.termId === viewingTermId);
  const allAgreed = items.length > 0 && items.every((term) => agreed[term.termId]);

  return (
    <section className={styles.agreements} aria-label="약관 동의">
      {terms.isPending && <StateView kind="loading" />}
      {terms.isError && <LoadError error={terms.error} onRetry={() => void terms.refetch()} />}
      {terms.isSuccess && (
        <>
          <AgreementAll
            checked={allAgreed}
            onCheckedChange={(checked) => onChange(Object.fromEntries(items.map((term) => [term.termId, checked])))}
          />
          <div className={styles.agreementItems}>
            {items.map((term) => (
              <div key={term.termId} className={styles.agreementItem}>
                <CheckboxField
                  className={styles.agreementCheck}
                  label={`[${term.required ? '필수' : '선택'}] ${term.title}`}
                  checked={Boolean(agreed[term.termId])}
                  onCheckedChange={(checked) => onChange({ ...agreed, [term.termId]: checked })}
                />
                {term.contentUrl ? (
                  <a
                    className={styles.agreementView}
                    href={term.contentUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${term.title} 보기`}
                  >
                    보기
                  </a>
                ) : (
                  <button
                    type="button"
                    className={styles.agreementView}
                    aria-label={`${term.title} 보기`}
                    onClick={() => setViewingTermId(term.termId)}
                  >
                    보기
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
      {viewing && (
        <Dialog open title={viewing.title} onClose={() => setViewingTermId(undefined)}>
          <p className={styles.body}>{viewing.body}</p>
          <Button variant="tertiary" onClick={() => setViewingTermId(undefined)}>
            확인
          </Button>
        </Dialog>
      )}
    </section>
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
      <Button variant="tertiary" onClick={onClose}>
        닫기
      </Button>
    </Dialog>
  );
}
