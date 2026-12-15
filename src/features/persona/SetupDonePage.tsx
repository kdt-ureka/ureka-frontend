import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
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
 * 이름 붙이기는 사용성 테스트 뒤 빠졌다(#117). 캐릭터·안내는 카드 세로 가운데에 둔다. 안내 문구는 PD 리뷰(#120)로 바뀐 시안대로
 * #130(Figma 6286:29449 → 6294:29488): ‘유레카 AI 생성 성공!’ 칩은 뺐다. 캐릭터는 아래(69px, 투명도 2%)에서 모션을 재생하며 서서히 올라오고(모션은 원본의 2.3배 속도),
 * 모션이 끝나면 제목, 400ms 뒤 안내 두 줄이 한 번에 올라온다(PD 리뷰 #132)
 * 처음 만들었든 다시 설정했든 완료하면 그 페르소나 채팅으로 간다(PD 플로우, #93 리뷰). 다시 설정은 같은 페르소나라 기존 대화가 이어진다
 */
// PD 원본 ureka_turnaround_to_wavepose_v12(3.2초 · 한 번 재생)을 화면 크기의 2배(480)로 줄이고, 장마다 재생 시간만 2.3배 짧게 고쳐 1.4초에 끝난다(#132 리뷰 12/14)
const DONE_CHARACTER = '/assets/figma/onboarding/done-wavepose.webp';

let doneCharacterFile: Promise<Blob> | undefined;

/**
 * 한 번만 재생하는 움직이는 그림은 브라우저가 같은 주소끼리 재생 상태를 나눠 써서, 이전으로 갔다 돌아오면 마지막 장면에 멈춰 보인다(PD 리뷰 #132).
 * 파일은 한 번만 받아 두고, 화면에 들어올 때마다 새 주소(blob)를 만들어 처음부터 재생한다. 받지 못하면 원래 주소를 쓴다
 */
function useReplayingImage(src: string) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | undefined;
    doneCharacterFile ??= fetch(src).then((response) => {
      if (!response.ok) throw new Error(`이미지를 받지 못했어요 (${response.status})`);
      return response.blob();
    });
    doneCharacterFile.then(
      (file) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
      },
      () => {
        doneCharacterFile = undefined;
        if (!cancelled) setUrl(src);
      },
    );
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);
  return url;
}

export function SetupDonePage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const personas = useQuery(personasQuery);
  // 캐릭터 그림이 뜬 순간(움직이는 그림이 재생을 시작하는 때)부터 올라오기와 글자 순서를 잰다. 그림을 못 불러와도 글자는 보여 준다
  const [motionStarted, setMotionStarted] = useState(false);
  const characterSrc = useReplayingImage(DONE_CHARACTER);
  const startMotion = () => setMotionStarted(true);
  // 닉네임은 인사말에만 쓴다. 못 불러와도 화면은 그대로 보여 준다
  const me = useQuery(meQuery);
  if (personas.isPending || me.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;
  const persona = personas.data.customPersona;
  if (!persona) return <Navigate to={RECOMMEND_ENTRY_PATH} replace state={routeState} />;
  const nickname = me.data?.nickname;

  const finish = async (saved: Persona) => {
    const returnId = routeState?.returnConversationId;
    const destination =
      multiChatEnabled() && typeof returnId === 'string'
        ? conversationPath(returnId)
        : memberRecommendTarget({ ...personas.data, customPersona: saved }, routeState?.recommendationPrompt);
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
      <Stepper current={4} complete completeLabel="취향 설정 완료" />
      <div className={styles.stage}>
        <section className={styles.doneCard}>
          <img className={styles.doneGlow1} src="/assets/figma/onboarding/done-glow-1.svg" alt="" aria-hidden="true" />
          <img className={styles.doneGlow2} src="/assets/figma/onboarding/done-glow-2.svg" alt="" aria-hidden="true" />
          <img className={styles.doneGlow3} src="/assets/figma/onboarding/done-glow-3.svg" alt="" aria-hidden="true" />
          <div className={cx(styles.doneBody, motionStarted && styles.doneMotion)}>
            {characterSrc ? (
              <img
                className={styles.doneCharacter}
                src={characterSrc}
                alt=""
                aria-hidden="true"
                ref={(image) => {
                  if (image?.complete) startMotion();
                }}
                onLoad={startMotion}
                onError={startMotion}
              />
            ) : (
              <span className={styles.doneCharacter} aria-hidden="true" />
            )}
            <div className={styles.doneIntro}>
              <h1 className={cx(styles.doneTitle, styles.doneLine)}>
                {nickname && <span className={styles.doneNickname}>{nickname}</span>}
                {nickname ? ' 님, 오늘의 컨텐츠를 골라볼까요?' : '오늘의 컨텐츠를 골라볼까요?'}
              </h1>
              <p className={cx(styles.introDescription, styles.doneDescription)}>
                <span className={styles.doneLine}>알려 주신 취향에 맞춰 지금 볼 만한 작품을 찾아드려요</span>
                <span className={styles.doneLine}>취향 설정은 언제든지 변경할 수 있어요!</span>
              </p>
            </div>
          </div>
          <div className={styles.doneActions}>
            <Button size="l" variant="tertiary" className={styles.doneBack} onClick={back}>
              이전
            </Button>
            <Button size="l" onClick={() => void finish(persona)}>
              추천받으러 가기
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
