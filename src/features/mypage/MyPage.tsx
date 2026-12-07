import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
import { nicknameSchema } from '@/features/validation';
import { MyPageActivity } from './MyPageActivity';
import { MyPageTaste } from './MyPageTaste';
import styles from './MyPage.module.css';

const nicknameForm = z.object({ nickname: nicknameSchema });

/**
 * Figma MYPAGE-001 프로필 수정 모달(5345:27030): 왼쪽 위 ‘프로필 수정’ + 닫기, 가운데 큰 아바타(112),
 * 이름·이메일은 아래 선만 있는 줄, 맨 아래 수정하기. 프로필 사진 바꾸기 API가 없어 연필 배지는 달지 않는다
 */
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
    <Dialog open={open} title="프로필 수정" onClose={onClose} className={cx(styles.modal, styles.profileModal)}>
      <form className={styles.modalBody} onSubmit={submit} noValidate>
        <Avatar name={nickname} size="l" className={styles.modalAvatar} />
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
          <label className={styles.field}>
            <span className={styles.fieldLabel}>이메일</span>
            <input className={styles.fieldInput} value={email} readOnly />
          </label>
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
 * Figma MYPAGE-001 회원 탈퇴(5345:27249 · 5358:27881). 시안의 ‘비밀번호 재확인’은 탈퇴 API(API-AUTH-009)가
 * 비밀번호를 받지 않아 넣지 않고(#116 PR 요청), 확인 → 접수되면 캐릭터와 함께 완료 안내 → 확인을 누르면 홈으로 간다
 */
function WithdrawDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const mutation = useMutation({ mutationFn: withdraw, onSuccess: () => setDone(true) });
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
        <img src="/assets/figma/character/withdraw-character.webp" alt="" className={styles.withdrawCharacter} width={135} height={129} />
        <p className={styles.withdrawText}>
          유레카를 이용해 주셔서 감사합니다.
          <br />더 좋은 모습으로 만나뵐 수 있도록 노력하겠습니다.
        </p>
        <Button variant="tertiary" size="l" fullWidth onClick={() => void finish()}>
          확인
        </Button>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} title="회원 탈퇴" onClose={onClose} className={cx(styles.modal, styles.withdrawModal)}>
      <div className={styles.withdrawBody}>
        <strong className={styles.withdrawHeading}>정말 탈퇴할까요?</strong>
        <p className={styles.withdrawNote}>계정과 취향, 페르소나, 대화 기록이 바로 삭제되고 되돌릴 수 없어요.</p>
      </div>
      {mutation.isError && (
        <p role="alert" className={styles.formError}>
          {errorMessage(mutation.error)}
        </p>
      )}
      <Button variant="tertiary" size="l" fullWidth loading={mutation.isPending} onClick={() => mutation.mutate()}>
        탈퇴하기
      </Button>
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
              <p>이메일 로그인 · {me.data.email}</p>
            </div>
            <Button variant="tertiary" size="s" onClick={() => setProfileOpen(true)}>
              프로필 수정
            </Button>
          </section>

          {PREVIEW_FEATURES && <MyPageTaste />}

          <MyPageActivity />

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
      <WithdrawDialog open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />
    </Page>
  );
}
