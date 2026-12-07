import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { ApiError, invalidResponse } from '@/app/api/ApiError';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { TextLink } from '@/components/atoms/TextLink';
import { TextField } from '@/components/molecules/TextField';
import { Toast } from '@/components/molecules/Toast';
import { Page } from '@/features/shared/Page';
import forms from '@/features/shared/forms.module.css';
import { errorMessage } from '@/features/shared/errors';
import { codeSchema, emailSchema, passwordSchema } from '@/features/validation';
import { confirmEmailCode, lookupUsername, resetPassword, sendEmailCode } from './api';
import { EmailVerificationFields } from './EmailVerificationFields';
import { useRecoveryProof, type RecoveryProof } from './recoveryContext';
import styles from './AccountRecovery.module.css';

type Stage = 'email' | 'code' | 'result' | 'password' | 'expired';
interface Values {
  email: string;
  code: string;
  newPassword: string;
  confirmation: string;
}

const INVALID_PASSWORD = '10~64자, 영문·숫자·특수문자 중 2종류 이상으로 입력해 주세요.';
const NOT_FOUND = '가입한 계정이 없어요. 이메일을 다시 확인해 주세요.';
const RATE_LIMITED = '잠시 후 다시 시도해 주세요.';
/** Figma FIND-ID-002 재요청 제한 토스트 문구. 코드 발송 요청에서만 쓴다 */
const RESEND_LIMITED = '잠시 후 다시 시도해 주세요. 인증 코드는 1분에 한 번 받을 수 있어요.';
const initialValues = (email = ''): Values => ({ email, code: '', newPassword: '', confirmation: '' });
const timerText = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function validateEmail(value: string) {
  const result = emailSchema.safeParse(value);
  return result.success || result.error.issues[0].message;
}
function validateCode(value: string) {
  const result = codeSchema.safeParse(value);
  return result.success || result.error.issues[0].message;
}
const validatePassword = (value: string) => passwordSchema.safeParse(value).success || INVALID_PASSWORD;

export function AccountRecoveryPage({ mode }: { mode: 'username' | 'password' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { proof, setProof } = useRecoveryProof();
  const [stage, setStage] = useState<Stage>(() =>
    mode === 'password' && proof ? (proof.expiresAt > Date.now() ? 'password' : 'expired') : 'email',
  );
  const [email, setEmail] = useState(proof?.email ?? '');
  const [verification, setVerification] = useState<{ id: string; expiresAt: number } | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);
  const inFlight = useRef(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const {
    register,
    getValues,
    setError,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm<Values>({
    defaultValues: initialValues(email),
    mode: 'onBlur',
  });
  const matchesPassword = (value: string) => value === getValues('newPassword') || '비밀번호가 일치하지 않아요.';
  const deadline = proof?.expiresAt ?? verification?.expiresAt;
  const remaining = deadline === undefined ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));

  useEffect(() => () => activeRequest.current?.abort(), []);
  useEffect(() => {
    if (!['code', 'result', 'password'].includes(stage)) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [stage]);

  const expire = useCallback(() => {
    setProof(null);
    setUsername(null);
    setVerification(null);
    setFormError(null);
    reset(initialValues(email));
    setStage('expired');
  }, [email, reset, setProof]);

  useEffect(() => {
    if (!busy && deadline !== undefined && remaining === 0 && ['code', 'result', 'password'].includes(stage)) {
      activeRequest.current?.abort();
      inFlight.current = false;
      setBusy(false);
      expire();
    }
  }, [deadline, remaining, stage, expire, busy]);

  const restart = () => {
    setProof(null);
    setVerification(null);
    setUsername(null);
    setFormError(null);
    reset(initialValues(email));
    setStage('email');
  };
  const login = () => {
    setProof(null);
    void navigate('/login?mode=password', { replace: true, state: location.state });
  };
  const run = async (
    work: (signal: AbortSignal) => Promise<void>,
    onInvalidProof?: (error: ApiError) => void,
    rateLimitMessage = RATE_LIMITED,
  ) => {
    if (inFlight.current) return;
    inFlight.current = true;
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setFormError(null);
    setToast(null);
    try {
      await work(controller.signal);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 429) setToast(rateLimitMessage);
      else if (error instanceof ApiError && error.code === 'AUTH_EMAIL_NOT_VERIFIED') {
        if (onInvalidProof) onInvalidProof(error);
        else if (
          proof ||
          error.details.some((detail) => detail.field === 'emailVerificationToken' || ['EXPIRED', 'INVALID_STATE'].includes(detail.reason))
        )
          expire();
        else setError('code', { type: 'server', message: '인증 코드가 맞지 않아요. 다시 확인해 주세요.' });
      } else if (error instanceof ApiError && error.status === 404) {
        restart();
        setError('email', { type: 'server', message: NOT_FOUND });
      } else if (error instanceof ApiError && error.details.some((detail) => detail.field === 'newPassword')) {
        setError('newPassword', { type: 'server', message: INVALID_PASSWORD });
      } else setFormError(errorMessage(error));
    } finally {
      if (!controller.signal.aborted) {
        inFlight.current = false;
        setBusy(false);
      }
    }
  };

  const send = () => {
    const parsed = emailSchema.safeParse(stage === 'code' ? email : getValues('email'));
    if (!parsed.success) {
      setError('email', { type: 'validate', message: parsed.error.issues[0].message });
      return;
    }
    void run(
      async (signal) => {
        const result = await sendEmailCode(parsed.data, signal);
        if (signal.aborted) return;
        const expiresAt = Date.parse(result.expiresAt);
        if (!Number.isFinite(expiresAt) || !result.verificationId) throw invalidResponse(202);
        clearErrors();
        setProof(null);
        setEmail(parsed.data);
        reset(initialValues(parsed.data));
        setVerification({ id: result.verificationId, expiresAt });
        setNow(Date.now());
        setStage('code');
      },
      undefined,
      RESEND_LIMITED,
    );
  };

  const verify = () => {
    if (deadline !== undefined && Date.now() >= deadline) {
      expire();
      return;
    }
    const parsed = codeSchema.safeParse(getValues('code'));
    if (!proof && !parsed.success) {
      setError('code', { type: 'validate', message: parsed.error.issues[0].message });
      return;
    }
    if (!verification && !proof) return;
    let hasProof = Boolean(proof);
    void run(
      async (signal) => {
        let verified: RecoveryProof | null = proof;
        if (!verified && verification && parsed.success) {
          const result = await confirmEmailCode(verification.id, parsed.data, signal);
          if (signal.aborted) return;
          const expiresAt = Math.min(Date.parse(result.expiresAt), verification.expiresAt);
          if (!Number.isFinite(expiresAt) || !result.emailVerificationToken) throw invalidResponse(200);
          verified = { email, token: result.emailVerificationToken, expiresAt };
          if (Date.now() >= expiresAt) {
            expire();
            return;
          }
          hasProof = true;
          setProof(verified);
          clearErrors();
        }
        if (!verified) return;
        if (mode === 'password') {
          reset(initialValues(email));
          setStage('password');
          return;
        }
        const result = await lookupUsername({ email: verified.email, emailVerificationToken: verified.token }, signal);
        if (signal.aborted) return;
        if (!result.username) throw invalidResponse(200);
        setUsername(result.username);
        setStage('result');
      },
      (error) => {
        if (hasProof || error.details.some((detail) => ['EXPIRED', 'INVALID_STATE'].includes(detail.reason))) expire();
        else setError('code', { type: 'server', message: '인증 코드가 맞지 않아요. 다시 확인해 주세요.' });
      },
    );
  };

  const changePassword = () => {
    if (!proof || Date.now() >= proof.expiresAt) {
      expire();
      return;
    }
    clearErrors();
    const password = getValues('newPassword');
    const confirmation = getValues('confirmation');
    if (!passwordSchema.safeParse(password).success) {
      setError('newPassword', { type: 'validate', message: INVALID_PASSWORD });
      return;
    }
    if (password !== confirmation) {
      setError('confirmation', { type: 'validate', message: '비밀번호가 일치하지 않아요.' });
      return;
    }
    void run(async (signal) => {
      await resetPassword({ email: proof.email, emailVerificationToken: proof.token, newPassword: password }, signal);
      if (signal.aborted) return;
      reset(initialValues());
      setProof(null);
      notify('비밀번호를 바꿨어요. 모든 기기에서 로그아웃됐으니 새 비밀번호로 다시 로그인해 주세요.');
      void navigate('/login?mode=password', { replace: true, state: location.state });
    });
  };

  const signup = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    void navigate('/signup', { state: location.state });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (stage === 'email') send();
    else if (stage === 'code') verify();
    else if (stage === 'password') changePassword();
  };
  const title = stage === 'result' ? '아이디를 찾았어요' : mode === 'username' ? '아이디 찾기' : '비밀번호 재설정';
  const description =
    stage === 'email'
      ? '가입할 때 쓴 이메일로 인증 코드를 보내 드려요.'
      : stage === 'code'
        ? `${email} 으로 인증 코드를 보냈어요.`
        : stage === 'result'
          ? `${email} 으로 가입한 아이디예요.`
          : stage === 'password'
            ? `${email} 계정의 새 비밀번호를 입력해 주세요.`
            : undefined;

  return (
    <Page
      title={title}
      description={description}
      variant="recovery"
      authNotice={toast && <Toast type="error" message={toast} className={styles.toast} onClose={() => setToast(null)} />}
      brand
      back={
        <IconButton
          icon="arrow-left"
          label="이전 단계로 돌아가기"
          disabled={busy}
          onClick={() => (stage === 'email' || stage === 'expired' || stage === 'result' ? login() : restart())}
        />
      }
    >
      {stage === 'expired' ? (
        <div className={styles.form}>
          <div className={styles.expired} role="alert">
            <strong>인증 시간이 지났어요</strong>
            <p>보안을 위해 인증은 코드를 받은 때부터 5분 동안만 유효해요. 이메일 인증부터 다시 해 주세요.</p>
          </div>
          <Button size="l" fullWidth onClick={restart}>
            이메일 인증 다시 하기
          </Button>
        </div>
      ) : stage === 'result' ? (
        <div className={styles.form}>
          <div className={styles.result}>
            <p className={styles.label}>아이디</p>
            <strong className={styles.username}>{username}</strong>
          </div>
          <div className={styles.actions}>
            <Button size="l" fullWidth onClick={login}>
              로그인하기
            </Button>
            <Button
              variant="tertiary"
              size="l"
              fullWidth
              onClick={() => {
                if (!proof || Date.now() >= proof.expiresAt) expire();
                else void navigate('/reset-password', { state: location.state });
              }}
            >
              비밀번호 재설정하기
            </Button>
            <p className={styles.hint}>인증 시간 안에는 메일을 다시 받지 않고 바로 바꿀 수 있어요 · 남은 시간 {timerText(remaining)}</p>
          </div>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit} noValidate>
          <div className={styles.fields}>
            {stage === 'password' ? (
              <>
                <TextField
                  label="새 비밀번호"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  disabled={busy}
                  helper="10~64자, 영문·숫자·특수문자 중 2종류 이상"
                  error={errors.newPassword?.message}
                  {...register('newPassword', { validate: validatePassword })}
                  trailing={
                    <IconButton
                      icon={showPassword ? 'eye' : 'eye-off'}
                      label="새 비밀번호 표시 전환"
                      size="m"
                      className={styles.passwordToggle}
                      onClick={() => setShowPassword((value) => !value)}
                    />
                  }
                />
                <TextField
                  label="새 비밀번호 확인"
                  type={showConfirmation ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="새 비밀번호 다시 입력"
                  disabled={busy}
                  error={errors.confirmation?.message}
                  {...register('confirmation', { validate: matchesPassword })}
                  trailing={
                    <IconButton
                      icon={showConfirmation ? 'eye' : 'eye-off'}
                      label="새 비밀번호 확인 표시 전환"
                      size="m"
                      className={styles.passwordToggle}
                      onClick={() => setShowConfirmation((value) => !value)}
                    />
                  }
                />
              </>
            ) : (
              <>
                <EmailVerificationFields
                  email={{
                    ...register('email', { validate: validateEmail }),
                    placeholder: 'example@eureka.com',
                    readOnly: stage === 'code',
                    disabled: busy,
                    error: errors.email?.message,
                    // 코드 단계의 이메일은 Figma에서 Disabled 모양이다. 값은 보내야 해서 disabled 대신 읽기 전용으로 두고 흐리게만 한다
                    className: stage === 'code' ? styles.emailMuted : undefined,
                  }}
                  code={
                    stage === 'code'
                      ? {
                          ...register('code', { validate: validateCode }),
                          readOnly: Boolean(proof),
                          disabled: busy,
                          error: errors.code?.message,
                          helper: `남은 시간 ${timerText(remaining)} · 인증은 5분 동안 유효해요`,
                        }
                      : undefined
                  }
                />
                {stage === 'code' ? (
                  <div className={styles.inline}>
                    메일을 받지 못했나요?{' '}
                    <Button variant="ghost" size="s" className={styles.textButton} disabled={busy} onClick={send}>
                      다시 보내기
                    </Button>
                  </div>
                ) : (
                  mode === 'username' && (
                    <div className={styles.inline}>
                      처음이라면{' '}
                      <TextLink tone="brand" href="/signup" onClick={signup}>
                        회원가입하기
                      </TextLink>
                    </div>
                  )
                )}
              </>
            )}
          </div>
          {stage === 'password' && <p className={styles.note}>비밀번호를 바꾸면 다른 기기의 로그인이 모두 끊겨요.</p>}
          {formError && (
            <p className={forms.formError} role="alert">
              {formError}
            </p>
          )}
          <Button type="submit" size="l" fullWidth disabled={busy}>
            {busy
              ? '처리 중…'
              : stage === 'email'
                ? '인증 코드 받기'
                : stage === 'password'
                  ? '비밀번호 바꾸기'
                  : mode === 'username'
                    ? '아이디 찾기'
                    : '다음'}
          </Button>
        </form>
      )}
    </Page>
  );
}
