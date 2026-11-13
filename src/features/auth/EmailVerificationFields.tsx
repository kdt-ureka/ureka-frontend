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
      <div className={forms.row}>
        <TextField {...email} className={`${forms.grow} ${email.className ?? ''}`} label="이메일" type="email" autoComplete="email" />
        {emailAction}
      </div>
      {code && (
        <div className={forms.row}>
          <TextField
            {...code}
            className={`${forms.grow} ${code.className ?? ''}`}
            label="인증 코드"
            inputMode="numeric"
            autoComplete="one-time-code"
          />
          {codeAction}
        </div>
      )}
      {verified && <p className={forms.hint}>이메일 인증을 완료했어요.</p>}
    </>
  );
}
