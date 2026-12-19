import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ChangeEvent, type CompositionEvent, type FocusEvent, type FormEvent } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { returnLocationStateOf, returnPathOf, returnState } from '@/app/returnPath';
import { z } from 'zod';
import { ApiError } from '@/app/api/ApiError';
import { signIn } from '@/app/api/session';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { TextField } from '@/components/molecules/TextField';
import { PERSONA_SETUP_START_PATH } from '@/features/persona/entry';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import {
  NICKNAME_MAX,
  NICKNAME_MESSAGE,
  agreementsSchema,
  codeSchema,
  countChars,
  emailSchema,
  nicknameSchema,
  passwordSchema,
  usernameSchema,
} from '@/features/validation';
import { checkAvailability, confirmEmailCode, sendEmailCode, signup, termsQuery } from './api';
import { AuthBackButton } from './AuthBackButton';
import { EmailVerificationFields } from './EmailVerificationFields';
import { SignupTerms } from './TermsAgreementDialog';
import styles from './SignupPage.module.css';

const signupSchema = z.object({
  email: emailSchema,
  code: z.string(),
  password: passwordSchema,
  username: usernameSchema,
  nickname: nicknameSchema,
});

type SignupValues = z.input<typeof signupSchema>;

const FIELDS = ['email', 'code', 'password', 'username', 'nickname'] as const;
/** PD 리뷰(#125): 조건에 맞지 않으면 오류 문구와 함께 입력칸을 0.32초 흔드는 칸(인증 코드 포함, PD 확인) */
type ShakeField = 'email' | 'code' | 'username' | 'password' | 'nickname';
const SHAKE_FIELDS: ShakeField[] = ['email', 'code', 'username', 'password', 'nickname'];
const NEED_AGREEMENT = '필수 약관에 동의해 주세요.';
const NEED_EMAIL = '이메일 인증을 완료해 주세요.';
const CODE_MISMATCH = '인증 코드를 확인해 주세요.';

export function SignupPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [emailToken, setEmailToken] = useState<string | null>(null);
  const [agreed, setAgreed] = useState<Record<string, boolean>>({});
  const [termsError, setTermsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    resetField,
    handleSubmit,
    setError,
    clearErrors,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues, unknown, z.output<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    mode: 'onBlur',
    defaultValues: { email: '', code: '', password: '', username: '', nickname: '' },
  });

  // 흔들 때마다 숫자를 올리고 두 클래스를 번갈아 써서 연달아 흔들 수 있게 한다
  const [shakes, setShakes] = useState<Record<ShakeField, number>>({ email: 0, code: 0, username: 0, password: 0, nickname: 0 });
  const shake = (...fields: ShakeField[]) =>
    setShakes((current) => ({ ...current, ...Object.fromEntries(fields.map((field) => [field, current[field] + 1])) }));
  const shakeClass = (field: ShakeField) => (shakes[field] === 0 ? undefined : shakes[field] % 2 ? styles.shakeA : styles.shakeB);
  // 입력칸을 벗어날 때(onBlur) 새 오류 문구가 뜨면 흔든다. 같은 문구가 그대로면 다시 흔들지 않는다.
  // 버튼·가입하기처럼 직접 흔드는 곳은 shakeFor로 문구를 먼저 기록해 두 번 흔들리지 않게 한다
  const shownErrors = useRef<Partial<Record<ShakeField, string>>>({});
  const shakeFor = (entries: Array<[ShakeField, string | undefined]>) => {
    for (const [field, message] of entries) shownErrors.current[field] = message ?? '';
    shake(...entries.map(([field]) => field));
  };
  const errorKey = SHAKE_FIELDS.map((field) => errors[field]?.message ?? '').join('\n');
  useEffect(() => {
    const messages = errorKey.split('\n');
    const changed = SHAKE_FIELDS.filter((field, index) => messages[index] && messages[index] !== shownErrors.current[field]);
    SHAKE_FIELDS.forEach((field, index) => (shownErrors.current[field] = messages[index]));
    // 닉네임 10자 초과는 입력할 때 따로 흔든다
    const fields = changed.filter((field) => field !== 'nickname' || messages[SHAKE_FIELDS.indexOf('nickname')] !== NICKNAME_MESSAGE);
    if (fields.length) setShakes((current) => ({ ...current, ...Object.fromEntries(fields.map((field) => [field, current[field] + 1])) }));
  }, [errorKey]);

  const sendCode = async () => {
    const email = emailSchema.safeParse(getValues('email'));
    if (!email.success) {
      setError('email', { type: 'validate', message: email.error.issues[0].message });
      shakeFor([['email', email.error.issues[0].message]]);
      return;
    }
    setEmailBusy(true);
    setFormError(null);
    try {
      const { verificationId: id } = await sendEmailCode(email.data);
      clearErrors('email');
      resetField('code');
      setVerificationId(id);
    } catch (error) {
      if (!applyFieldErrors(error, setError, FIELDS)) setFormError(errorMessage(error));
    } finally {
      setEmailBusy(false);
    }
  };

  const confirmCode = async () => {
    const code = codeSchema.safeParse(getValues('code'));
    if (!code.success) {
      setError('code', { type: 'validate', message: code.error.issues[0].message });
      shakeFor([['code', code.error.issues[0].message]]);
      return;
    }
    if (!verificationId) return;
    setEmailBusy(true);
    setFormError(null);
    try {
      const { emailVerificationToken } = await confirmEmailCode(verificationId, code.data);
      clearErrors(['code', 'email']);
      setEmailToken(emailVerificationToken);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'AUTH_EMAIL_NOT_VERIFIED') {
        setError('code', { type: 'server', message: CODE_MISMATCH });
        shakeFor([['code', CODE_MISMATCH]]);
      } else if (!applyFieldErrors(error, setError, FIELDS)) setFormError(errorMessage(error));
    } finally {
      setEmailBusy(false);
    }
  };

  /** 입력칸을 벗어날 때의 안내일 뿐이다. 조회 실패는 무시하고 가입 시점 판단에 맡긴다 */
  const checkDuplicate = async (field: 'username' | 'nickname') => {
    const parsed = (field === 'username' ? usernameSchema : nicknameSchema).safeParse(getValues(field));
    if (!parsed.success) return;
    try {
      const { available } = await checkAvailability(field === 'username' ? 'USERNAME' : 'NICKNAME', parsed.data);
      if (!available) applyFieldErrors(duplicated(field), setError, FIELDS);
    } catch {
      // 가입 요청에서 서버가 다시 확인한다
    }
  };

  const withDuplicateCheck = (field: 'username' | 'nickname') => {
    const registered = register(field);
    return {
      ...registered,
      onBlur: async (event: FocusEvent<HTMLInputElement>) => {
        await registered.onBlur(event);
        await checkDuplicate(field);
      },
    };
  };

  /**
   * PD 리뷰(#109, 12/8): 닉네임은 11번째 글자부터 입력되지 않게 막고, 그때 입력칸을 흔들며 오류 문구를 보여 준다.
   * 한글은 11번째 글자 조합이 시작되는 순간 조합을 끝내고(포커스를 잠깐 뺐다 돌려준다) 그 글자를 지운다.
   * 조합 중에 값을 바로 자르면 입력기가 글자를 겹쳐 쓰므로 이렇게 한다. 영문·숫자와 같은 시점에 막힌다
   */
  const endingComposition = useRef(false);
  const nicknameField = withDuplicateCheck('nickname');
  const registeredNickname = {
    ...nicknameField,
    onBlur: async (event: FocusEvent<HTMLInputElement>) => {
      if (!endingComposition.current) await nicknameField.onBlur(event);
    },
  };
  /** 10자를 넘으면 앞 10자만 남기고 true를 돌려준다 */
  const trimNickname = (input: HTMLInputElement) => {
    if (countChars(input.value) <= NICKNAME_MAX) return false;
    input.value = [...input.value].slice(0, NICKNAME_MAX).join('');
    return true;
  };
  /** 막았으면 흔들고 문구를 띄운다. 글자를 지워 10자보다 짧아지면 그 문구를 거둔다 */
  const warnNickname = (input: HTMLInputElement, trimmed: boolean) => {
    if (trimmed) {
      setError('nickname', { type: 'maxLength', message: NICKNAME_MESSAGE });
      shake('nickname');
    } else if (errors.nickname?.type === 'maxLength' && countChars(input.value) < NICKNAME_MAX) {
      clearErrors('nickname');
    }
  };
  const changeNickname = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    if ((event.nativeEvent as InputEvent).isComposing) {
      if (countChars(input.value) > NICKNAME_MAX) {
        endingComposition.current = true;
        input.blur();
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
        endingComposition.current = false;
      }
      return registeredNickname.onChange(event);
    }
    const trimmed = trimNickname(input);
    await registeredNickname.onChange(event);
    warnNickname(event.target, trimmed);
  };
  const endNicknameComposition = async (event: CompositionEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const trimmed = trimNickname(input);
    if (trimmed) await registeredNickname.onChange({ target: input, type: 'change' });
    warnNickname(input, trimmed);
  };

  const registeredEmail = register('email');

  /** 인증 코드는 보낸 주소에만 유효하다. 주소를 고치면 인증을 처음부터 다시 한다 */
  const changeEmail = (event: ChangeEvent<HTMLInputElement>) => {
    setVerificationId(null);
    resetField('code');
    return registeredEmail.onChange(event);
  };

  /** 가입하기에서 걸린 칸을 흔든다 */
  const shakeInvalid = (invalid: FieldErrors<SignupValues>) =>
    shakeFor(SHAKE_FIELDS.filter((field) => invalid[field]).map((field) => [field, invalid[field]?.message]));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (!emailToken) {
      event.preventDefault();
      setError('email', { type: 'validate', message: NEED_EMAIL });
      shakeFor([['email', NEED_EMAIL]]);
      return;
    }
    void handleSubmit(async (values) => {
      setFormError(null);
      const terms = queryClient.getQueryData(termsQuery.queryKey) ?? [];
      const agreements = terms.map((term) => ({ termId: term.termId, agreed: Boolean(agreed[term.termId]) }));
      const termsAgreed = terms.length > 0 && agreementsSchema(terms).safeParse(agreements).success;
      setTermsError(termsAgreed ? null : NEED_AGREEMENT);
      if (!termsAgreed) return;

      // PD 이슈 #163: 가입하면 온보딩을 이어서 띄운다. 로그인되는 순간 비회원 전용 화면이 돌아갈 곳(from)으로 보내므로,
      // 가입 요청 전에 돌아갈 곳을 온보딩으로 바꿔 둔다(로그인 직후에 바꾸면 화면이 바뀐 주소 상태를 읽기 전에 이동한다).
      // 온보딩을 닫으면 원래 가려던 곳(from)으로 가고, 추천 질문 같은 이어 갈 값은 그대로 넘긴다. 가입에 실패하면 되돌린다
      const originalState: unknown = location.state;
      const carried = returnLocationStateOf(originalState);
      await navigate(location.pathname, {
        replace: true,
        state: returnState(PERSONA_SETUP_START_PATH, {
          ...(typeof carried === 'object' && carried !== null ? carried : {}),
          from: returnPathOf(originalState),
        }),
      });
      try {
        const { accessToken } = await signup({
          username: values.username,
          nickname: values.nickname,
          password: values.password,
          email: values.email,
          emailVerificationToken: emailToken,
          agreements,
        });
        signIn(accessToken);
        notify('로그인했어요.', 'success');
      } catch (error) {
        await navigate(location.pathname, { replace: true, state: originalState });
        if (error instanceof ApiError && error.code === 'AUTH_TERM_VERSION_CHANGED') {
          setAgreed({});
          await queryClient.invalidateQueries({ queryKey: termsQuery.queryKey });
          setTermsError('약관이 변경되었어요. 약관을 다시 확인해 주세요.');
          return;
        }
        if (error instanceof ApiError && error.code === 'AUTH_EMAIL_NOT_VERIFIED') {
          setEmailToken(null);
          setVerificationId(null);
          setError('email', { type: 'server', message: NEED_EMAIL });
          return;
        }
        if (!applyFieldErrors(error, setError, FIELDS)) setFormError(errorMessage(error));
      }
    }, shakeInvalid)(event);
  };

  return (
    <Page title="이메일 가입하기" className={styles.signup} variant="recovery" brand back={<AuthBackButton fallback="/login" />}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.fields}>
          <EmailVerificationFields
            email={{
              ...registeredEmail,
              onChange: changeEmail,
              readOnly: emailBusy || Boolean(emailToken),
              placeholder: 'example@eureka.com',
              error: errors.email?.message,
              required: true,
              'aria-label': '이메일',
              className: shakeClass('email'),
            }}
            emailAction={
              !emailToken && (
                <Button variant="tertiary" size="s" disabled={emailBusy} onClick={() => void sendCode()}>
                  {verificationId ? '인증 코드 다시 받기' : '인증 코드 받기'}
                </Button>
              )
            }
            code={
              verificationId && !emailToken
                ? {
                    ...register('code'),
                    placeholder: '인증 코드 6자리 입력',
                    helper: '인증 코드는 5분 동안 유효해요',
                    error: errors.code?.message,
                    className: shakeClass('code'),
                  }
                : undefined
            }
            codeAction={
              <Button variant="tertiary" size="s" disabled={emailBusy} onClick={() => void confirmCode()}>
                인증 확인
              </Button>
            }
            verified={Boolean(emailToken)}
          />
          {/* PD 리뷰(#110): 이메일 → 인증 코드 → 아이디 → 비밀번호 → 닉네임 */}
          <TextField
            label="아이디"
            aria-label="아이디"
            required
            autoComplete="username"
            placeholder="아이디 입력"
            helper="영문 소문자와 숫자 4~20자"
            error={errors.username?.message}
            {...withDuplicateCheck('username')}
            className={shakeClass('username')}
          />
          <TextField
            label="비밀번호"
            aria-label="비밀번호"
            required
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="비밀번호 입력"
            helper="영문, 숫자, 특수문자 중 2개 조합 10자리 이상 입력"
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
            className={shakeClass('password')}
          />
          <TextField
            label="닉네임"
            aria-label="닉네임"
            required
            placeholder="2글자 이상 입력"
            error={errors.nickname?.message}
            {...registeredNickname}
            className={shakeClass('nickname')}
            onChange={changeNickname}
            onCompositionEnd={endNicknameComposition}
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
          {termsError && <p className={forms.formError}>{termsError}</p>}
        </div>
        {formError && (
          <p role="alert" className={forms.formError}>
            {formError}
          </p>
        )}
        <Button type="submit" size="l" fullWidth disabled={emailBusy || isSubmitting}>
          가입하기
        </Button>
      </form>
    </Page>
  );
}

function duplicated(field: 'username' | 'nickname') {
  return new ApiError({ status: 409, code: 'AUTH_DUPLICATED_VALUE', message: '', details: [{ field, reason: 'DUPLICATED' }] });
}
