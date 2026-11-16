import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { logout } from '@/app/api/session';
import { notify } from '@/app/notice';
import { MyPageDiscovered, PREVIEW_FEATURES } from '@/app/previewFeatures';
import { Button } from '@/components/atoms/Button';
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
import forms from '@/features/shared/forms.module.css';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import { nicknameSchema } from '@/features/validation';
import styles from './MyPage.module.css';
import { AdminEntryLink } from './AdminEntryLink';

const nicknameForm = z.object({ nickname: nicknameSchema });

function NicknameForm({ nickname }: { nickname: string }) {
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
      notify('닉네임을 저장했어요.');
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['nickname'])) setFormError(errorMessage(error));
    }
  });

  return (
    <form className={forms.form} onSubmit={submit} noValidate>
      <TextField id="nickname" label="닉네임" helper="2~10자의 영문·숫자·한글" error={errors.nickname?.message} {...register('nickname')} />
      {formError && (
        <p role="alert" className={forms.formError}>
          {formError}
        </p>
      )}
      <div className={forms.actions}>
        <Button type="submit" variant="secondary" disabled={isSubmitting}>
          닉네임 저장
        </Button>
      </div>
    </form>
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
    <Dialog open={open} title="정말 탈퇴할까요?" onClose={onClose}>
      <p className={forms.hint}>계정과 취향, 페르소나, 대화 기록이 바로 삭제되고 되돌릴 수 없어요.</p>
      {mutation.isError && (
        <p role="alert" className={forms.formError}>
          {errorMessage(mutation.error)}
        </p>
      )}
      <div className={forms.actions}>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          탈퇴하기
        </Button>
      </div>
    </Dialog>
  );
}

function ActivitySummary() {
  const activity = useQuery(activityQuery);
  if (!activity.data) return null;
  return (
    <div className={styles.activity} role="group" aria-label="본 작품">
      <strong>{activity.data.watchedCount}</strong>
      <span>본 작품</span>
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
      <p className={forms.hint}>하나도 고르지 않으면 전체 작품에서 추천해요.</p>
      {save.isError && (
        <p role="alert" className={forms.formError}>
          {errorMessage(save.error)}
        </p>
      )}
      <div className={forms.actions}>
        <Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate(value)}>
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
    <section className={forms.section} aria-label="이용 OTT">
      <h2 className={forms.sectionTitle}>이용 OTT</h2>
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

export function MyPage() {
  const navigate = useNavigate();
  const me = useQuery(meQuery);
  const logoutHere = useLogout();
  const [termsOpen, setTermsOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  return (
    <Page title="마이페이지" className={styles.page}>
      {me.isPending && <StateView kind="loading" />}
      {me.isError && <LoadError error={me.error} onRetry={() => void me.refetch()} />}
      {me.data && (
        <>
          <p className={styles.greeting}>
            <strong>안녕하세요 {me.data.nickname} 님.</strong>
            <span>당신의 취향이 이곳에 모여 있어요.</span>
          </p>

          <section className={styles.profileCard} aria-label="프로필">
            <div className={styles.avatar} aria-hidden="true">
              {me.data.nickname.slice(0, 1)}
            </div>
            <div className={styles.profileInfo}>
              <h2>{me.data.nickname}</h2>
              <p>
                로그인 · <span>{me.data.username ?? me.data.email.split('@')[0]}</span>@
                <span>{me.data.email.split('@')[1] ?? 'example.com'}</span>
              </p>
            </div>
            <Button variant="secondary" size="m" onClick={() => document.getElementById('nickname')?.focus()}>
              프로필 수정
            </Button>
          </section>

          <ActivitySummary />

          {MyPageDiscovered && (
            <Suspense fallback={null}>
              <MyPageDiscovered />
            </Suspense>
          )}

          <section className={styles.settings} aria-labelledby="settings-title">
            <h2 id="settings-title">계정 설정</h2>
            <div className={styles.settingList}>
              {PREVIEW_FEATURES && (
                <div className={styles.settingRow}>
                  <span>알림 설정</span>
                  <span aria-hidden="true">›</span>
                </div>
              )}
              <button type="button" className={styles.settingRow} onClick={() => void logoutHere()}>
                <span>로그아웃</span>
                <span aria-hidden="true">›</span>
              </button>
              <button type="button" className={`${styles.settingRow} ${styles.dangerRow}`} onClick={() => setWithdrawOpen(true)}>
                <span>회원 탈퇴</span>
                <span aria-hidden="true">›</span>
              </button>
            </div>
          </section>

          <section className={styles.accountActions} aria-label="추가 계정 기능">
            <NicknameForm nickname={me.data.nickname} />
            <OttPreferenceForm />
            <div className={forms.actions}>
              <AdminEntryLink />
              <Button variant="secondary" onClick={() => navigate('/persona/manage')}>
                페르소나 관리
              </Button>
              <Button variant="secondary" onClick={() => setTermsOpen(true)}>
                약관 보기
              </Button>
            </div>
          </section>
        </>
      )}
      <TermsViewDialog open={termsOpen} onClose={() => setTermsOpen(false)} />
      <WithdrawDialog open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />
    </Page>
  );
}
