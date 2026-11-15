import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { z } from 'zod';
import { signIn } from '@/app/api/session';
import { PREVIEW_FEATURES } from '@/app/previewFeatures';
import { returnPathOf } from '@/app/returnPath';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { SocialButton, type SocialProvider } from '@/components/atoms/SocialButton';
import { TextField } from '@/components/molecules/TextField';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import { loginSchema } from '@/features/validation';
import { login } from './api';
import styles from './LoginPage.module.css';

type LoginValues = z.input<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [socialMessage, setSocialMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues, unknown, z.output<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { loginId: '', password: '' },
  });

  if (PREVIEW_FEATURES && searchParams.get('mode') !== 'password') {
    return (
      <Page title="시작하기" variant="social" brand>
        <div className={styles.socialButtons} aria-label="소셜 로그인 선택">
          {[
            ['kakao', '카카오로 계속하기'],
            ['google', 'Google로 계속하기'],
            ['naver', '네이버로 계속하기'],
            ['apple', 'Apple로 계속하기'],
          ].map(([provider, label]) => (
            <SocialButton
              key={provider}
              provider={provider as SocialProvider}
              label={label}
              className={`${styles.socialButton} ${styles[provider]}`}
              onClick={() => setSocialMessage('소셜 로그인은 준비 중입니다')}
            />
          ))}
        </div>
        <div className={styles.socialDivider}>
          <span />
          <span>또는</span>
          <span />
        </div>
        <Button variant="secondary" className={styles.emailContinue} onClick={() => void navigate('/signup', { state: location.state })}>
          이메일로 계속하기(회원가입)
        </Button>
        <Button
          variant="ghost"
          className={styles.passwordEntry}
          onClick={() => void navigate('/login?mode=password', { state: location.state })}
        >
          아이디·비밀번호로 로그인
        </Button>
        {socialMessage && (
          <p className={styles.socialMessage} role="status">
            {socialMessage}
          </p>
        )}
      </Page>
    );
  }

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const { accessToken, nextPath } = await login(values);
      signIn(accessToken);
      await navigate(returnPathOf(location.state, nextPath), { replace: true });
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['loginId', 'password'])) setFormError(errorMessage(error));
    }
  });

  return (
    <Page title="로그인" variant="auth" brand>
      <form className={forms.form} onSubmit={submit} noValidate>
        <TextField
          aria-label="아이디 또는 이메일"
          placeholder="아이디 또는 이메일"
          autoComplete="username"
          error={errors.loginId?.message}
          {...register('loginId')}
        />
        <TextField
          aria-label="비밀번호"
          placeholder="비밀번호"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          error={errors.password?.message}
          trailing={
            <IconButton
              icon={showPassword ? 'eye-off' : 'eye'}
              size="s"
              label="표시 전환"
              onClick={() => setShowPassword((visible) => !visible)}
            />
          }
          {...register('password')}
        />
        <label className={styles.remember}>
          <input type="checkbox" />
          <span>로그인 상태 유지</span>
        </label>
        {formError && (
          <p role="alert" className={forms.formError}>
            {formError}
          </p>
        )}
        <Button type="submit" size="l" disabled={isSubmitting}>
          로그인
        </Button>
        <div className={styles.authLinks}>
          <Button variant="ghost" onClick={() => navigate('/find-id', { state: location.state })}>
            아이디 찾기
          </Button>
          <i aria-hidden="true">·</i>
          <Button variant="ghost" onClick={() => navigate('/reset-password', { state: location.state })}>
            비밀번호 재설정
          </Button>
          <i aria-hidden="true">·</i>
          <Button variant="ghost" onClick={() => navigate('/signup', { state: location.state })}>
            회원가입
          </Button>
        </div>
        {PREVIEW_FEATURES && (
          <Button variant="ghost" className={styles.socialBack} onClick={() => void navigate('/login', { state: location.state })}>
            소셜 로그인으로 돌아가기
          </Button>
        )}
      </form>
    </Page>
  );
}
