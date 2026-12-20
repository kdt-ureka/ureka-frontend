import { Button } from '@/components/atoms/Button';
import { Dialog } from '@/components/organisms/Dialog';
import forms from '@/features/shared/forms.module.css';
import styles from './GoogleLoginNotice.module.css';

interface Props {
  onContinue: () => void;
  onCancel: () => void;
}

/**
 * 구글 화면으로 넘어가기 전에 먼저 보여 주는 안내. 구글에서 돌아온 직후(닉네임 입력과 약관 동의 전)에
 * 구글 계정 식별값과 이메일이 임시로 저장되므로, 받는 항목·목적·보관 기간을 미리 알린다.
 * 서비스 약관 동의는 이 안내가 아니라 구글 로그인 뒤 가입 단계에서 받는다. 원본은 ureka-docs `terms/개인정보-수집·이용-동의.md`.
 */
export function GoogleLoginNotice({ onContinue, onCancel }: Props) {
  return (
    <Dialog open title="구글 로그인 전에 확인해 주세요" onClose={onCancel}>
      <ul className={styles.list}>
        <li>
          <strong>받는 정보</strong> 구글 계정 식별값(구글이 계정마다 정한 고유 번호)과, 구글이 제공하는 경우 이메일입니다. 구글 비밀번호는 받지 않아요.
        </li>
        <li>
          <strong>쓰는 곳</strong> 구글 계정 확인, 가입 진행(닉네임 입력·약관 동의), 회원 확인과 로그인에 써요.
        </li>
        <li>
          <strong>가입을 끝내지 않으면</strong> 구글 로그인을 마치면 닉네임 입력과 약관 동의 전에도 이 정보가 임시로 저장돼요. 가입을 끝내지 않으면 7일이 지난 뒤 삭제해요. 삭제는 정해진 주기로 해서 7일이 지난 직후가 아닐 수 있어요.
        </li>
      </ul>
      <p className={forms.hint}>서비스 이용약관과 개인정보 수집·이용 동의는 구글 로그인 뒤 가입 단계에서 받아요.</p>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel}>
          취소
        </Button>
        <Button onClick={onContinue}>확인하고 구글로 계속하기</Button>
      </div>
    </Dialog>
  );
}
