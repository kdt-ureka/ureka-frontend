import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { logout } from '@/app/api/session';
import { notify } from '@/app/notice';
import { MyPageDiscovered, PREVIEW_FEATURES } from '@/app/previewFeatures';
import { Avatar } from '@/components/atoms/Avatar';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { StateView } from '@/components/molecules/StateView';
import { TextField } from '@/components/molecules/TextField';
import { Dialog } from '@/components/organisms/Dialog';
import type { Catalogs } from '@/app/api/contract';
import { activityQuery, meQuery, updateNickname, withdraw } from '@/features/auth/api';
import { TermsViewDialog } from '@/features/auth/TermsAgreementDialog';
import { useLogout } from '@/features/auth/useLogout';
import { catalogsQuery, personasQuery, preferencesQuery, updateOttProviders } from '@/features/persona/api';
import { OttPicker } from '@/features/persona/PreferencePickers';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import { cx } from '@/lib/cx';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import { nicknameSchema } from '@/features/validation';
import styles from './MyPage.module.css';
import { AdminEntryLink } from './AdminEntryLink';

const nicknameForm = z.object({ nickname: nicknameSchema });

/** Figma MYPAGE-001 프로필 수정 모달: 큰 아바타 + 이름(닉네임) + 이메일(읽기 전용) + 수정하기 */
function ProfileDialog({ open, nickname, email, onClose }: { open: boolean; nickname: string; email: string; onClose: () => void }) {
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
    <Dialog open={open} title="프로필 수정" onClose={onClose} className={styles.modal}>
      <form className={styles.modalBody} onSubmit={submit} noValidate>
        {/* 프로필 사진 바꾸기 API가 없어 연필 배지(Avatar edit)는 달지 않는다 */}
        <Avatar name={nickname} size="l" className={styles.modalAvatar} />
        <TextField
          id="nickname"
          label="닉네임"
          helper="2~10자의 영문·숫자·한글"
          error={errors.nickname?.message}
          {...register('nickname')}
        />
        <TextField id="profile-email" label="이메일" value={email} readOnly />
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

function WithdrawDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: withdraw,
    onSuccess: async () => {
      // 계정이 지워지면 진행 중이던 요청의 401로 토큰이 먼저 해제되어 가드가 로그인으로 보낼 수 있다.
      // 그래서 앞뒤로 옮겨 어느 순서로 끝나도 홈에 도착하게 한다
      await navigate('/', { replace: true });
      await logout();
      await navigate('/', { replace: true });
      notify('탈퇴가 완료되었어요.');
    },
  });
  return (
    <Dialog open={open} title="정말 탈퇴할까요?" onClose={onClose} className={styles.modal}>
      <p className={styles.modalText}>계정과 취향, 페르소나, 대화 기록이 바로 삭제되고 되돌릴 수 없어요.</p>
      {mutation.isError && (
        <p role="alert" className={styles.formError}>
          {errorMessage(mutation.error)}
        </p>
      )}
      <div className={styles.modalActions}>
        <Button variant="ghost" size="l" fullWidth onClick={onClose}>
          취소
        </Button>
        <Button variant="tertiary" size="l" fullWidth loading={mutation.isPending} onClick={() => mutation.mutate()}>
          탈퇴하기
        </Button>
      </div>
      <IconButton icon="close" label="닫기" variant="ghost" size="s" className={styles.modalClose} onClick={onClose} />
    </Dialog>
  );
}

/** Figma 활동 카드(본 작품). 찜한 작품·평가 작품 수는 API가 없어 그리지 않는다 */
function ActivitySummary() {
  const activity = useQuery(activityQuery);
  if (!activity.data) return null;
  return (
    <div className={styles.stats}>
      <div className={styles.statCard} role="group" aria-label="본 작품">
        <strong>{activity.data.watchedCount}</strong>
        <span>본 작품</span>
      </div>
    </div>
  );
}

function OttPicking({ initial, catalogs }: { initial: string[]; catalogs: Catalogs }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(initial);
  const save = useMutation({
    mutationFn: updateOttProviders,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: preferencesQuery.queryKey });
      await queryClient.invalidateQueries({ queryKey: personasQuery.queryKey });
      notify('이용 OTT를 저장했어요.');
    },
  });
  return (
    <>
      <OttPicker catalogs={catalogs} value={value} onChange={setValue} />
      <p className={styles.hint}>하나도 고르지 않으면 전체 작품에서 추천해요.</p>
      {save.isError && (
        <p role="alert" className={styles.formError}>
          {errorMessage(save.error)}
        </p>
      )}
      <div className={styles.panelActions}>
        <Button variant="tertiary" disabled={save.isPending} onClick={() => save.mutate(value)}>
          이용 OTT 저장
        </Button>
      </div>
    </>
  );
}

function OttPreferenceForm() {
  const preferences = useQuery(preferencesQuery);
  const catalogs = useQuery(catalogsQuery);
  const failure = preferences.error ?? catalogs.error;
  return (
    <section className={styles.panel} aria-labelledby="ott-title">
      <h2 id="ott-title" className={styles.panelTitle}>
        이용 OTT
      </h2>
      {failure && (
        <LoadError
          error={failure}
          onRetry={() => {
            void preferences.refetch();
            void catalogs.refetch();
          }}
        />
      )}
      {preferences.data && catalogs.data && <OttPicking initial={preferences.data.ottProviderIds} catalogs={catalogs.data} />}
    </section>
  );
}

function SettingRow({ label, danger, onClick }: { label: string; danger?: boolean; onClick?: () => void }) {
  const content = (
    <>
      <span>{label}</span>
      <Icon name="chevron-right" size="s" className={styles.chevron} />
    </>
  );
  const className = cx(styles.settingRow, danger && styles.dangerRow);
  if (!onClick) return <div className={className}>{content}</div>;
  return (
    <button type="button" className={className} onClick={onClick}>
      {content}
    </button>
  );
}

export function MyPage() {
  const navigate = useNavigate();
  const me = useQuery(meQuery);
  const logoutHere = useLogout();
  const [termsOpen, setTermsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const activity = <ActivitySummary />;

  return (
    <Page title="마이페이지" className={styles.page}>
      {me.isPending && <StateView kind="loading" />}
      {me.isError && <LoadError error={me.error} onRetry={() => void me.refetch()} />}
      {me.data && (
        <>
          <div className={styles.intro}>
            <p className={styles.greeting}>
              <strong>안녕하세요 {me.data.nickname} 님.</strong>
              <span>당신의 취향이 이곳에 모여 있어요.</span>
            </p>

            <section className={styles.profileCard} aria-label="프로필">
              <Avatar name={me.data.nickname} size="m" />
              <div className={styles.profileInfo}>
                <h2>{me.data.nickname}</h2>
                <p>로그인 · {me.data.email}</p>
              </div>
              <Button variant="tertiary" size="l" onClick={() => setProfileOpen(true)}>
                프로필 수정
              </Button>
            </section>
          </div>

          {MyPageDiscovered ? (
            <Suspense fallback={activity}>
              <MyPageDiscovered summary={activity} />
            </Suspense>
          ) : (
            activity
          )}

          <section className={styles.panel} aria-labelledby="settings-title">
            <h2 id="settings-title" className={styles.panelTitle}>
              계정 설정
            </h2>
            <div className={styles.settingList}>
              <AdminEntryLink />
              {PREVIEW_FEATURES && <SettingRow label="알림 설정" />}
              <SettingRow label="페르소나 관리" onClick={() => void navigate('/persona/manage')} />
              <SettingRow label="약관 보기" onClick={() => setTermsOpen(true)} />
              <SettingRow label="로그아웃" onClick={() => void logoutHere()} />
              <SettingRow label="회원 탈퇴" danger onClick={() => setWithdrawOpen(true)} />
            </div>
          </section>

          <OttPreferenceForm />
          <ProfileDialog open={profileOpen} nickname={me.data.nickname} email={me.data.email} onClose={() => setProfileOpen(false)} />
        </>
      )}
      <TermsViewDialog open={termsOpen} onClose={() => setTermsOpen(false)} />
      <WithdrawDialog open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />
    </Page>
  );
}
