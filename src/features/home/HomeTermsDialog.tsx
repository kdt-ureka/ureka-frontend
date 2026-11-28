import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { Dialog } from '@/components/organisms/Dialog';
import { termsQuery } from '@/features/auth/api';
import { LoadError } from '@/features/shared/LoadError';
import styles from './HomeTermsDialog.module.css';

const SERVICE_TERM_CODE = 'service';

interface HomeTermsDialogProps {
  open: boolean;
  onClose: () => void;
}

/** 푸터 "이용약관" · Figma Modal · 약관(3356:49670) 모양에 약관 API의 서비스 이용약관 본문을 넣는다 (#77) */
export function HomeTermsDialog({ open, onClose }: HomeTermsDialogProps) {
  const terms = useQuery({ ...termsQuery, enabled: open });
  const term = terms.data?.find((item) => item.code.toLowerCase() === SERVICE_TERM_CODE);

  return (
    <Dialog open={open} title={term?.title ?? '이용약관'} onClose={onClose} className={styles.panel}>
      {terms.isPending && <StateView kind="loading" />}
      {terms.isError && <LoadError error={terms.error} onRetry={() => void terms.refetch()} />}
      {term && <div className={styles.body}>{term.body}</div>}
      <Button size="l" fullWidth onClick={onClose}>
        확인
      </Button>
    </Dialog>
  );
}
