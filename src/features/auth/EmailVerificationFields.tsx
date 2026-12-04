import type { ReactNode, Ref } from 'react';
import { TextField, type TextFieldProps } from '@/components/molecules/TextField';
import forms from '@/features/shared/forms.module.css';

type InputProps = TextFieldProps & { ref?: Ref<HTMLInputElement> };

interface EmailVerificationFieldsProps {
  email: InputProps;
  code?: InputProps;
  emailAction?: ReactNode;
  codeAction?: ReactNode;
  verified?: boolean;
}

/** 가입·계정 찾기에서 같은 이메일/코드 입력 부품과 문구를 쓴다. 동작은 각 화면에서 담당한다. */
export function EmailVerificationFields({ email, code, emailAction, codeAction, verified }: EmailVerificationFieldsProps) {
  return (
    <>
      {/* Figma Text Field · Button: 인증 버튼은 입력칸 안 오른쪽에 둔다 */}
      <TextField {...email} action={emailAction || undefined} label="이메일" type="email" autoComplete="email" />
      {code && (
        <TextField
          {...code}
          action={codeAction || undefined}
          label="인증 코드"
          inputMode="numeric"
          autoComplete="one-time-code"
        />
      )}
      {verified && <p className={forms.hint}>이메일 인증을 완료했어요.</p>}
    </>
  );
}
