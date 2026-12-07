import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { Persona } from '@/app/api/contract';
import { Button } from '@/components/atoms/Button';
import { VisuallyHidden } from '@/components/atoms/VisuallyHidden';
import { StateView } from '@/components/molecules/StateView';
import { Stepper } from '@/components/organisms/Stepper';
import { meQuery } from '@/features/auth/api';
import { conversationPath, multiChatEnabled } from '@/features/chat/conversationRoutes';
import { LoadError } from '@/features/shared/LoadError';
import { errorMessage } from '@/features/shared/errors';
import { personaNameSchema } from '@/features/validation';
import { personasQuery, updatePersona } from './api';
import { memberRecommendTarget, RECOMMEND_ENTRY_PATH } from './entry';
import { startEditing } from './setupStore';
import styles from './SetupLayout.module.css';

/** Validation 기준 문서의 페르소나 이름 최대 글자 수(personaNameSchema). Figma 카운터는 8이지만 문서 기준을 따른다 */
const NAME_MAX = 20;

/**
 * Figma REC_SETUP-006(2460:6283). 모든 단계를 마친 뒤 만든 페르소나를 알려 주고 이름을 정한다(REC_SETUP-007).
 * 처음 만들었든 다시 설정했든 완료하면 그 페르소나 채팅으로 간다(PD 플로우, #93 리뷰). 다시 설정은 같은 페르소나라 기존 대화가 이어진다
 */
export function SetupDonePage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const queryClient = useQueryClient();
  const personas = useQuery(personasQuery);
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // 닉네임은 인사말에만 쓴다. 못 불러와도 화면은 그대로 보여 준다
  const me = useQuery(meQuery);
  if (personas.isPending || me.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;
  const persona = personas.data.customPersona;
  if (!persona) return <Navigate to={RECOMMEND_ENTRY_PATH} replace state={routeState} />;
  const nickname = me.data?.nickname;
  const value = name ?? persona.name;

  const finish = async (target: Persona) => {
    setError(null);
    const parsed = personaNameSchema.safeParse(value);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    let saved = target;
    if (parsed.data !== target.name) {
      setSaving(true);
      try {
        saved = await updatePersona(target.personaId, { name: parsed.data });
        const current = queryClient.getQueryData(personasQuery.queryKey);
        if (current) queryClient.setQueryData(personasQuery.queryKey, { ...current, customPersona: saved });
      } catch (failure) {
        setError(errorMessage(failure));
        setSaving(false);
        return;
      }
    }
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
            <div className={styles.doneNameField}>
              <label>
                <VisuallyHidden>페르소나 이름</VisuallyHidden>
                <input
                  className={styles.doneName}
                  value={value}
                  placeholder="이름을 정해주세요"
                  maxLength={NAME_MAX}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <span className={styles.doneCounter} aria-hidden="true">
                {[...value].length} / {NAME_MAX}
              </span>
              {error && (
                <p role="alert" className={styles.doneError}>
                  {error}
                </p>
              )}
            </div>
          </div>
          <div className={styles.doneActions}>
            <Button size="l" variant="tertiary" disabled={saving} onClick={back}>
              이전
            </Button>
            <Button size="l" loading={saving} onClick={() => void finish(persona)}>
              완료하고 시작하기
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
