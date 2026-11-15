import { useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { VisuallyHidden } from '@/components/atoms/VisuallyHidden';
import { StateView } from '@/components/molecules/StateView';
import { Stepper } from '@/components/organisms/Stepper';
import { meQuery } from '@/features/auth/api';
import { LoadError } from '@/features/shared/LoadError';
import { personasQuery } from './api';
import { RECOMMEND_ENTRY_PATH } from './entry';
import styles from './SetupLayout.module.css';

/** Figma REC_SETUP-006. 모든 단계를 마친 뒤 만든 페르소나를 알려 준다 */
export function SetupDonePage() {
  const navigate = useNavigate();
  const personas = useQuery(personasQuery);
  // 닉네임은 인사말에만 쓴다. 못 불러와도 화면은 그대로 보여 준다
  const me = useQuery(meQuery);
  if (personas.isPending || me.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;
  const persona = personas.data.customPersona;
  if (!persona) return <Navigate to={RECOMMEND_ENTRY_PATH} replace />;
  const nickname = me.data?.nickname;
  return (
    <div className={styles.page}>
      <Stepper current={4} complete />
      <div className={styles.stage}>
        <section className={styles.doneCard}>
          <img className={styles.doneGlow1} src="/assets/figma/onboarding/done-glow-1.svg" alt="" aria-hidden="true" />
          <img className={styles.doneGlow2} src="/assets/figma/onboarding/done-glow-2.svg" alt="" aria-hidden="true" />
          <img className={styles.doneGlow3} src="/assets/figma/onboarding/done-glow-3.svg" alt="" aria-hidden="true" />
          <div className={styles.doneBody}>
            <p className={styles.doneBadge}>AI 페르소나 생성 완료</p>
            <img className={styles.doneCharacter} src="/assets/figma/onboarding/done-character.webp" alt="" aria-hidden="true" />
            <div className={styles.doneIntro}>
              <h1 className={styles.doneTitle}>
                {nickname && (
                  <>
                    <span className={styles.doneNickname}>{nickname}</span>{' '}
                  </>
                )}
                AI 페르소나가 생성되었어요
              </h1>
              <p className={styles.introDescription}>
                {`알려주신 취향을 기억하는 ${nickname ? `${nickname}님` : '나'}만의 추천 페르소나예요.\n이름은 나중에 언제든 바꿀 수 있어요!`}
              </p>
            </div>
            <p className={styles.doneName}>
              <VisuallyHidden>페르소나 이름 </VisuallyHidden>
              {persona.name}
            </p>
          </div>
          <div className={styles.doneActions}>
            <Button size="l" onClick={() => navigate('/')}>
              완료하고 시작하기
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
