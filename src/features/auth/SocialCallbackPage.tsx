import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FocusEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '@/app/api/ApiError';
import { signIn } from '@/app/api/session';
import { RestoreFailed } from '@/app/guards';
import { notify } from '@/app/notice';
import { returnLocationStateOf, returnPathOf } from '@/app/returnPath';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { TextField } from '@/components/molecules/TextField';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import { agreementsSchema, nicknameSchema } from '@/features/validation';
import { checkAvailability, socialSignup, termsQuery } from './api';
import { AuthBackButton } from './AuthBackButton';
import { SignupTerms } from './TermsAgreementDialog';
import { readReturn, rememberRecentProvider, rememberReturn, socialErrorMessage } from './social';
import styles from './SignupPage.module.css';

const EXPIRED = '가입 시간이 지났어요. 소셜 로그인부터 다시 해 주세요.';

/**
 * 구글·네이버에서 돌아오는 화면. 서버가 주소에 결과(result)만 싣고 토큰은 쿠키로 준다.
 * 로그인 성공이면 앱 시작 때의 로그인 복원이 그 쿠키로 끝내므로, 여기서는 복원이 끝나기를 기다렸다가 보낸다.
 */
export function SocialCallbackPage() {
  const status = useSessionStatus();
  const [params] = useSearchParams();
  const result = params.get('result');

  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'member') return <Finish provider={params.get('provider')} />;
  if (result === 'SIGNUP_REQUIRED') return <SocialSignup />;
  if (result === 'LOGIN' && status === 'unknown') return <RestoreFailed />;
  return <BackToLogin message={socialErrorMessage(params.get('error'))} />;
}

/** 로그인이 끝났다. 처음에 가려던 화면으로 보낸다 */
function Finish({ provider }: { provider: string | null }) {
  const navigate = useNavigate();
  const [returnTo] = useState(readReturn);
  useEffect(() => {
    rememberReturn(null);
    rememberRecentProvider(provider);
    void navigate(returnPathOf(returnTo), { replace: true, state: returnLocationStateOf(returnTo) });
    notify('로그인했어요.', 'success');
  }, [navigate, provider, returnTo]);
  return <StateView kind="loading" />;
}

function BackToLogin({ message }: { message: string | null }) {
  const navigate = useNavigate();
  useEffect(() => {
    // 로그인 화면이 돌아갈 곳을 이어받아, 다른 방법으로 로그인해도 처음 화면으로 간다
    void navigate('/login', { replace: true, state: readReturn() });
    if (message) notify(message, 'error');
  }, [navigate, message]);
  return <StateView kind="loading" />;
}

const schema = z.object({ nickname: nicknameSchema });
const FIELDS = ['nickname'] as const;

/** 처음 온 소셜 계정. 닉네임과 약관 동의만 받으면 가입이 끝난다. 가입 중이라는 표시는 서버 쿠키(30분)에 있다 */
function SocialSignup() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [agreed, setAgreed] = useState<Record<string, boolean>>({});
  const [termsError, setTermsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: { nickname: '' },
  });

  /** 입력칸을 벗어날 때의 안내일 뿐이다. 조회 실패는 무시하고 가입 시점 판단에 맡긴다 */
  const checkDuplicate = async () => {
    const parsed = nicknameSchema.safeParse(getValues('nickname'));
    if (!parsed.success) return;
    try {
      const { available } = await checkAvailability('NICKNAME', parsed.data);
      // 조회하는 동안 값을 고쳤으면 이전 값의 결과는 버린다
      if (!available && getValues('nickname') === parsed.data)
        setError('nickname', { type: 'server', message: '이미 사용 중인 닉네임이에요.' });
    } catch {
      // 가입 요청에서 서버가 다시 확인한다
    }
  };
  const nickname = register('nickname');

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const terms = queryClient.getQueryData(termsQuery.queryKey) ?? [];
    const agreements = terms.map((term) => ({ termId: term.termId, agreed: Boolean(agreed[term.termId]) }));
    const termsAgreed = terms.length > 0 && agreementsSchema(terms).safeParse(agreements).success;
    setTermsError(termsAgreed ? null : '필수 약관에 동의해 주세요.');
    if (!termsAgreed) return;

    try {
      const { accessToken } = await socialSignup({ nickname: values.nickname, agreements });
      // 회원이 되면 위의 SocialCallbackPage가 Finish로 넘긴다
      signIn(accessToken);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'AUTH_TERM_VERSION_CHANGED') {
        setAgreed({});
        await queryClient.invalidateQueries({ queryKey: termsQuery.queryKey });
        setTermsError('약관이 변경되었어요. 약관을 다시 확인해 주세요.');
        return;
      }
      if (error instanceof ApiError && error.status === 401) {
        await navigate('/login', { replace: true, state: readReturn() });
        notify(EXPIRED, 'error');
        return;
      }
      if (!applyFieldErrors(error, setError, FIELDS)) setFormError(errorMessage(error));
    }
  });

  return (
    <Page
      title="소셜 계정으로 가입하기"
      description="닉네임을 정하고 약관에 동의하면 가입이 끝나요."
      className={styles.signup}
      variant="recovery"
      brand
      back={<AuthBackButton fallback="/login" />}
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={forms.section}>
          <TextField
            label="닉네임"
            aria-label="닉네임"
            required
            placeholder="2글자 이상 입력"
            error={errors.nickname?.message}
            {...nickname}
            onBlur={async (event: FocusEvent<HTMLInputElement>) => {
              await nickname.onBlur(event);
              await checkDuplicate();
            }}
          />
        </div>
        <div className={forms.section}>
          <SignupTerms
            agreed={agreed}
            onChange={(next) => {
              setAgreed(next);
              setTermsError(null);
            }}
          />
          {termsError && (
            <p role="alert" className={forms.formError}>
              {termsError}
            </p>
          )}
        </div>
        {formError && (
          <p role="alert" className={forms.formError}>
            {formError}
          </p>
        )}
        <Button type="submit" size="l" fullWidth disabled={isSubmitting}>
          가입하기
        </Button>
      </form>
    </Page>
  );
}
