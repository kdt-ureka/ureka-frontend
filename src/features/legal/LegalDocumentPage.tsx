import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { StateView } from '@/components/molecules/StateView';
import { termsQuery } from '@/features/auth/api';
import { PRIVACY_POLICY_BODY, PRIVACY_POLICY_TITLE } from '@/features/home/privacyPolicy';
import { LoadError } from '@/features/shared/LoadError';
import styles from './LegalDocumentPage.module.css';

const SERVICE_TERM_CODE = 'service';

function LegalDocument({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </article>
  );
}

/** /privacy: 로그인 없이 보는 개인정보처리방침. 본문은 푸터 팝업(HomePrivacyDialog)과 같다 */
export function PrivacyPolicyPage() {
  return (
    <LegalDocument title={PRIVACY_POLICY_TITLE}>
      <div className={styles.body}>{PRIVACY_POLICY_BODY}</div>
    </LegalDocument>
  );
}

/** /terms: 로그인 없이 보는 이용약관. 본문은 푸터 팝업(HomeTermsDialog)처럼 약관 API의 서비스 이용약관이다 */
export function TermsPage() {
  const terms = useQuery(termsQuery);
  const term = terms.data?.find((item) => item.code.toLowerCase() === SERVICE_TERM_CODE);

  return (
    <LegalDocument title={term?.title ?? '이용약관'}>
      {terms.isPending && <StateView kind="loading" />}
      {terms.isError && <LoadError error={terms.error} onRetry={() => void terms.refetch()} />}
      {term && <div className={styles.body}>{term.body}</div>}
    </LegalDocument>
  );
}
