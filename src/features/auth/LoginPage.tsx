import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type MouseEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import type { z } from 'zod';
import { signIn } from '@/app/api/session';
import { notify } from '@/app/notice';
import { PREVIEW_FEATURES } from '@/app/previewFeatures';
import { returnLocationStateOf, returnPathOf } from '@/app/returnPath';
import { Button } from '@/components/atoms/Button';
import { Divider } from '@/components/atoms/Divider';
import { IconButton } from '@/components/atoms/IconButton';
import { SocialButton, type SocialProvider } from '@/components/atoms/SocialButton';
import { TextLink } from '@/components/atoms/TextLink';
import { TextField } from '@/components/molecules/TextField';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import { loginSchema } from '@/features/validation';
import { login } from './api';
import { AuthBackButton } from './AuthBackButton';
import { LoginShowcase } from './LoginShowcase';
import styles from './LoginPage.module.css';

type LoginValues = z.input<typeof loginSchema>;

/** Figma AUTH-001 순서 */
const SOCIAL_PROVIDERS: { provider: SocialProvider; label: string }[] = [
  { provider: 'kakao', label: '카카오 계속하기' },
  { provider: 'google', label: 'Google 계속하기' },
  { provider: 'naver', label: '네이버 계속하기' },
  { provider: 'apple', label: 'Apple 계속하기' },
];

/**
 * 최근에 로그인한 소셜 계정. 소셜 로그인이 연동되면 그 값을 돌려준다.
 * 지금은 소셜 로그인이 동작하지 않아 항상 없음이고, 그래서 "최근에 사용했어요" 배지도 보이지 않는다.
 */
function recentSocialProvider(): SocialProvider | null {
  return null;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [socialMessage, setSocialMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const recentProvider = recentSocialProvider();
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

  /** 링크 주소는 그대로 두고, 앱 안에서는 돌아갈 곳(state)을 넘기며 이동한다 */
  const go = (path: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    void navigate(path, { state: location.state });
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const { accessToken, nextPath } = await login(values);
      signIn(accessToken);
      await navigate(returnPathOf(location.state, nextPath), { replace: true, state: returnLocationStateOf(location.state) });
      notify('로그인했어요.', 'success');
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['loginId', 'password'])) setFormError(errorMessage(error));
    }
  });

  return (
    <Page
      title={
        <>
          {/* PD 이슈 #159 UX 라이팅: 위 줄 Secondary, 아래 줄 Primary */}
          <span className={styles.titleGreeting}>반가워요,</span> 오늘 뭘 볼지, 바로 골라드릴게요!
        </>
      }
      variant="auth"
      className={styles.login}
      brand
      brandArt={<LoginShowcase />}
      back={<AuthBackButton fallback="/" />}
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.fields}>
          <TextField
            aria-label="아이디"
            placeholder="아이디"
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
                icon={showPassword ? 'eye' : 'eye-off'}
                label="표시 전환"
                className={styles.passwordToggle}
                onClick={() => setShowPassword((visible) => !visible)}
              />
            }
            {...register('password')}
          />
        </div>
        {formError && (
          <p role="alert" className={forms.formError}>
            {formError}
          </p>
        )}
        <Button type="submit" variant="tertiary" size="l" fullWidth disabled={isSubmitting}>
          로그인
        </Button>
        <nav className={styles.authLinks} aria-label="계정 도움">
          <TextLink href="/find-id" onClick={go('/find-id')}>
            아이디 찾기
          </TextLink>
          <Divider orientation="vertical" className={styles.linkDivider} />
          <TextLink href="/reset-password" onClick={go('/reset-password')}>
            비밀번호 재설정
          </TextLink>
          <Divider orientation="vertical" className={styles.linkDivider} />
          {/* Figma Account links: 회원가입만 굵게, 색은 다른 링크와 같은 text/secondary */}
          <TextLink href="/signup" onClick={go('/signup')} className={styles.signupLink}>
            회원가입
          </TextLink>
        </nav>
      </form>
      {PREVIEW_FEATURES && (
        <>
          <div className={styles.socialDivider}>
            <Divider className={styles.dividerLine} />
            <span>또는</span>
            <Divider className={styles.dividerLine} />
          </div>
          <section className={styles.socialSection} aria-label="소셜 로그인 선택">
            {/* PD 이슈 #159 UX 라이팅: '1초만에 가입'만 brand/primary */}
            <p className={styles.socialHeading}>
              소셜 계정으로 <span className={styles.socialHighlight}>1초만에 가입</span>하고 시작해 보세요
            </p>
            <div className={styles.socialButtons}>
              {SOCIAL_PROVIDERS.map(({ provider, label }) => (
                <div key={provider} className={styles.socialItem}>
                  <SocialButton
                    provider={provider}
                    label={label}
                    className={provider === 'google' ? styles.googleButton : undefined}
                    onClick={() => setSocialMessage('소셜 로그인은 준비 중입니다')}
                  />
                  {provider === recentProvider && <span className={styles.recentBadge}>최근에 사용했어요</span>}
                </div>
              ))}
            </div>
            {socialMessage && (
              <p className={styles.socialMessage} role="status">
                {socialMessage}
              </p>
            )}
          </section>
        </>
      )}
    </Page>
  );
}
