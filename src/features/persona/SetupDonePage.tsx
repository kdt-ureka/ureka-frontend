import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { Persona } from '@/app/api/contract';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { Stepper } from '@/components/organisms/Stepper';
import { meQuery } from '@/features/auth/api';
import { conversationPath, multiChatEnabled } from '@/features/chat/conversationRoutes';
import { LoadError } from '@/features/shared/LoadError';
import { cx } from '@/lib/cx';
import { personasQuery } from './api';
import { memberRecommendTarget, RECOMMEND_ENTRY_PATH } from './entry';
import { startEditing } from './setupStore';
import styles from './SetupLayout.module.css';

/**
 * Figma REC_SETUP-006(2834:41670). 모든 단계를 마친 뒤 만든 유레카 AI를 알려 준다.
 * 이름 붙이기는 사용성 테스트 뒤 빠졌다(#117). 남은 칩·캐릭터·안내는 카드 세로 가운데에 둔다. 안내 문구는 PD 리뷰(#120)로 바뀐 시안대로
 * 처음 만들었든 다시 설정했든 완료하면 그 페르소나 채팅으로 간다(PD 플로우, #93 리뷰). 다시 설정은 같은 페르소나라 기존 대화가 이어진다
 */
export function SetupDonePage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const personas = useQuery(personasQuery);
  // 닉네임은 인사말에만 쓴다. 못 불러와도 화면은 그대로 보여 준다
  const me = useQuery(meQuery);
  if (personas.isPending || me.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;
  const persona = personas.data.customPersona;
  if (!persona) return <Navigate to={RECOMMEND_ENTRY_PATH} replace state={routeState} />;
  const nickname = me.data?.nickname;
  const description = [
    `입력해 주신 취향을 바탕으로 ${nickname ? `${nickname}님` : '나'}에게 꼭 맞는 추천 AI를 만들었어요.`,
    '앞으로 유레카 AI가 취향에 맞는 작품을 찾아드릴게요.',
  ].join('\n');

  const finish = async (saved: Persona) => {
    const returnId = routeState?.returnConversationId;
    const destination =
      multiChatEnabled() && typeof returnId === 'string'
        ? conversationPath(returnId)
        : memberRecommendTarget({ ...personas.data, customPersona: saved });
    await navigate(destination, {
      state: routeState,
      replace: typeof routeState?.recommendationPrompt === 'string',
    });
  };

  // Figma ‘이전’: 3단계로 돌아가 고른 취향을 고친다. 페르소나는 이미 있으므로 다시 설정하기와 같이 고친다
  const back = () => {
    startEditing(persona);
    void navigate('/persona/setup/era', stepNavigation);
  };

  return (
    <div className={styles.page}>
      <Stepper current={4} complete />
      <div className={styles.stage}>
        <section className={styles.doneCard}>
          <img className={styles.doneGlow1} src="/assets/figma/onboarding/done-glow-1.svg" alt="" aria-hidden="true" />
          <img className={styles.doneGlow2} src="/assets/figma/onboarding/done-glow-2.svg" alt="" aria-hidden="true" />
          <img className={styles.doneGlow3} src="/assets/figma/onboarding/done-glow-3.svg" alt="" aria-hidden="true" />
          <div className={styles.doneBody}>
            <p className={styles.doneBadge}>유레카 AI 생성 완료</p>
            <img className={styles.doneCharacter} src="/assets/figma/onboarding/done-character.webp" alt="" aria-hidden="true" />
            <div className={styles.doneIntro}>
              <h1 className={styles.doneTitle}>
                {nickname && <span className={styles.doneNickname}>{nickname}</span>}
                {nickname ? ' 님의 유레카 AI가 생성되었어요' : '유레카 AI가 생성되었어요'}
              </h1>
              <p className={cx(styles.introDescription, styles.doneDescription)}>
                {description}
              </p>
            </div>
          </div>
          <div className={styles.doneActions}>
            <Button size="l" variant="tertiary" className={styles.doneBack} onClick={back}>
              이전
            </Button>
            <Button size="l" onClick={() => void finish(persona)}>
              완료하고 시작하기
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
