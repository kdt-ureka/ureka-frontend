import { Button } from '@/components/atoms/Button';
import { Dialog } from '@/components/organisms/Dialog';
import { PRIVACY_POLICY_BODY, PRIVACY_POLICY_TITLE } from './privacyPolicy';
import styles from './HomeTermsDialog.module.css';

interface HomePrivacyDialogProps {
  open: boolean;
  onClose: () => void;
}

/** 푸터 "개인정보처리방침" · 이용약관과 같은 Figma Modal · 약관(3356:49670) 모양으로 연다 (PD: 이용약관처럼 모달) */
export function HomePrivacyDialog({ open, onClose }: HomePrivacyDialogProps) {
  return (
    <Dialog open={open} title={PRIVACY_POLICY_TITLE} onClose={onClose} className={styles.panel}>
      <div className={styles.body}>{PRIVACY_POLICY_BODY}</div>
      <Button size="l" fullWidth onClick={onClose}>
        확인
      </Button>
    </Dialog>
  );
}
