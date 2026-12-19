import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { logout } from '@/app/api/session';
import { notify } from '@/app/notice';
import { PREVIEW_FEATURES } from '@/app/previewFeatures';
import { Avatar } from '@/components/atoms/Avatar';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { StateView } from '@/components/molecules/StateView';
import { Dialog } from '@/components/organisms/Dialog';
import { meQuery, updateNickname, withdraw } from '@/features/auth/api';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import { cx } from '@/lib/cx';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import { emailSchema, nicknameSchema } from '@/features/validation';
import { MyPageActivity } from './MyPageActivity';
import { MyPageTaste } from './MyPageTaste';
import styles from './MyPage.module.css';

const nicknameForm = z.object({ nickname: nicknameSchema });
const withdrawForm = z.object({ email: emailSchema, password: z.string().min(1, '비밀번호를 입력해 주세요.') });

/**
 * Figma MYPAGE-001 프로필 수정 모달(5345:27030): 왼쪽 위 ‘프로필 수정’ + 닫기, 가운데 큰 아바타(112),
 * 이름·이메일은 아래 선만 있는 줄, 맨 아래 수정하기. 연필 배지는 시안대로 보이지만 사진 바꾸기 API가 없어 누를 수 없다
 */
function ProfileDialog({ open, nickname, email, onClose }: { open: boolean; nickname: string; email: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof nicknameForm>, unknown, z.output<typeof nicknameForm>>({
    resolver: zodResolver(nicknameForm),
    mode: 'onBlur',
    values: { nickname },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      queryClient.setQueryData(meQuery.queryKey, await updateNickname(values.nickname));
      notify('프로필이 수정되었습니다');
      onClose();
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['nickname'])) setFormError(errorMessage(error));
    }
  });

  return (
    // PD 리뷰(#119): 열자마자 이름 칸을 활성화하지 않는다. 사용자가 고칠 칸을 누를 때 밑줄로 표시한다
    <Dialog open={open} title="프로필 수정" onClose={onClose} initialFocus="panel" className={cx(styles.modal, styles.profileModal)}>
      <form className={styles.modalBody} onSubmit={submit} noValidate>
        <Avatar name={nickname} size="l" edit className={styles.modalAvatar} />
        <div className={styles.fields}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>이름</span>
            <input
              className={styles.fieldInput}
              aria-invalid={errors.nickname ? true : undefined}
              aria-describedby={errors.nickname ? 'nickname-error' : undefined}
              {...register('nickname')}
            />
            {errors.nickname && (
              <span id="nickname-error" role="alert" className={styles.formError}>
                {errors.nickname.message}
              </span>
            )}
          </label>
          {email && (
            <label className={styles.field}>
              <span className={styles.fieldLabel}>이메일</span>
              <input className={styles.fieldInput} value={email} readOnly />
            </label>
          )}
        </div>
        {formError && (
          <p role="alert" className={styles.formError}>
            {formError}
          </p>
        )}
        <Button type="submit" variant="tertiary" size="l" fullWidth loading={isSubmitting}>
          수정하기
        </Button>
      </form>
      <IconButton icon="close" label="닫기" variant="ghost" size="s" className={styles.modalClose} onClick={onClose} />
    </Dialog>
  );
}

/**
 * Figma MYPAGE-001 회원 탈퇴(5345:27249 · 5358:27881): ‘비밀번호 재확인’(이메일 · 비밀번호) → 확인 →
 * 접수되면 캐릭터와 함께 완료 안내 → 확인을 누르면 홈으로 간다.
 * 이메일과 비밀번호가 맞는지는 서버가 확인하고(API-AUTH-009), 틀린 칸 아래에 안내를 띄운다
 * 소셜 계정은 비밀번호가 없어 입력칸 없이 한 번 더 묻기만 한다
 */
function WithdrawDialog({ open, social, onClose }: { open: boolean; social: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof withdrawForm>, unknown, z.output<typeof withdrawForm>>({
    resolver: zodResolver(withdrawForm),
    defaultValues: { email: '', password: '' },
  });
  const [socialPending, setSocialPending] = useState(false);
  const run = async (values: { email: string; password: string }) => {
    setFormError(null);
    try {
      await withdraw(values);
      setDone(true);
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['email', 'password'])) setFormError(errorMessage(error));
    }
  };
  const submitWithPassword = handleSubmit(run);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (!social) return void submitWithPassword(event);
    event.preventDefault();
    setSocialPending(true);
    void run({ email: '', password: '' }).finally(() => setSocialPending(false));
  };
  const finish = async () => {
    // 계정이 지워지면 진행 중이던 요청의 401로 토큰이 먼저 해제되어 가드가 로그인으로 보낼 수 있다.
    // 그래서 앞뒤로 옮겨 어느 순서로 끝나도 홈에 도착하게 한다
    await navigate('/', { replace: true });
    await logout();
    await navigate('/', { replace: true });
  };

  if (done) {
    return (
      <Dialog
        open={open}
        title="회원 탈퇴가 완료되었습니다"
        onClose={() => void finish()}
        className={cx(styles.modal, styles.withdrawModal)}
      >
        <img src="/assets/figma/character/withdraw-bye.webp" alt="" className={styles.withdrawCharacter} width={150} height={150} />
        <p className={styles.withdrawText}>
          유레카를 이용해 주셔서 감사합니다.
          <br />더 좋은 모습으로 만나뵐 수 있도록 노력하겠습니다.
        </p>
        <Button variant="tertiary" size="l" fullWidth onClick={() => void finish()}>
          확인
        </Button>
        <IconButton icon="close" label="닫기" variant="ghost" size="s" className={styles.modalClose} onClick={() => void finish()} />
      </Dialog>
    );
  }

  return (
    <Dialog open={open} title="회원 탈퇴" onClose={onClose} className={cx(styles.modal, styles.withdrawModal)}>
      <form className={styles.withdrawForm} onSubmit={submit} noValidate>
        <div className={styles.withdrawBody}>
          <strong className={styles.withdrawHeading}>{social ? '정말 탈퇴할까요?' : '비밀번호 재확인'}</strong>
          <p className={styles.withdrawNote}>
            {social ? '탈퇴하면 계정과 이용 기록이 지워지고 되돌릴 수 없어요.' : '본인 확인을 위해 비밀번호를 다시 한 번 입력해 주세요.'}
          </p>
        </div>
        {!social && (
          <div className={styles.withdrawFields}>
            <label className={styles.withdrawField}>
              <span className={styles.withdrawLabel}>
                이메일<span className={styles.required}>*</span>
              </span>
              <input
                type="email"
                className={styles.withdrawInput}
                placeholder="example@ureka.com"
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                {...register('email')}
              />
              {errors.email && (
                <span role="alert" className={styles.formError}>
                  {errors.email.message}
                </span>
              )}
            </label>
            <label className={styles.withdrawField}>
              <span className={styles.withdrawLabel}>
                비밀번호<span className={styles.required}>*</span>
              </span>
              <input
                type="password"
                className={styles.withdrawInput}
                placeholder="비밀번호"
                autoComplete="current-password"
                aria-invalid={errors.password ? true : undefined}
                {...register('password')}
              />
              {errors.password && (
                <span role="alert" className={styles.formError}>
                  {errors.password.message}
                </span>
              )}
            </label>
          </div>
        )}
        {formError && (
          <p role="alert" className={styles.formError}>
            {formError}
          </p>
        )}
        <Button type="submit" variant="tertiary" size="l" fullWidth loading={isSubmitting || socialPending}>
          확인
        </Button>
      </form>
      <IconButton icon="close" label="닫기" variant="ghost" size="s" className={styles.modalClose} onClick={onClose} />
    </Dialog>
  );
}

/** 설정 행: Figma 37 높이 · 위아래 14 · 위 구분선 border/default · Body/Small text/tertiary · 오른쪽 chevron 18 */
function SettingRow({ label, onClick }: { label: string; onClick?: () => void }) {
  const content = (
    <>
      <span>{label}</span>
      <Icon name="chevron-right" size="s" className={styles.chevron} />
    </>
  );
  if (!onClick) return <div className={styles.settingRow}>{content}</div>;
  return (
    <button type="button" className={styles.settingRow} onClick={onClick}>
      {content}
    </button>
  );
}

export function MyPage() {
  const me = useQuery(meQuery);
  const [profileOpen, setProfileOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  // 아이디가 없는 계정은 소셜 계정이다
  const social = me.data?.username === null;

  return (
    <Page title="마이페이지" className={styles.page}>
      {me.isPending && <StateView kind="loading" />}
      {me.isError && <LoadError error={me.error} onRetry={() => void me.refetch()} />}
      {me.data && (
        <div className={styles.stack}>
          <section className={styles.profileCard} aria-label="프로필">
            <Avatar name={me.data.nickname} size="m" />
            <div className={styles.profileInfo}>
              <h2>{me.data.nickname}</h2>
              <p>{[social ? '소셜 로그인' : '이메일 로그인', me.data.email].filter(Boolean).join(' · ')}</p>
            </div>
            <Button variant="tertiary" size="s" onClick={() => setProfileOpen(true)}>
              프로필 수정
            </Button>
          </section>

          {PREVIEW_FEATURES && <MyPageTaste />}

          {/* 찜·평가 완료 목록은 고정 시연 데이터라 운영 빌드에서는 숨긴다(사용성 테스트 전 결정, 12/15) */}
          {PREVIEW_FEATURES && <MyPageActivity />}

          <section className={styles.settings} aria-labelledby="settings-title">
            <h2 id="settings-title" className={styles.settingsTitle}>
              계정 설정
            </h2>
            <div className={styles.settingList}>
              {PREVIEW_FEATURES && <SettingRow label="알림 설정" />}
              <SettingRow label="회원 탈퇴" onClick={() => setWithdrawOpen(true)} />
            </div>
          </section>

          <ProfileDialog open={profileOpen} nickname={me.data.nickname} email={me.data.email} onClose={() => setProfileOpen(false)} />
        </div>
      )}
      <WithdrawDialog open={withdrawOpen} social={social} onClose={() => setWithdrawOpen(false)} />
    </Page>
  );
}
