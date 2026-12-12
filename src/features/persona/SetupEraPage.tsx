import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { ApiError } from '@/app/api/ApiError';
import { Button } from '@/components/atoms/Button';
import { errorMessage } from '@/features/shared/errors';
import { preferenceGenreIdsSchema } from '@/features/validation';
import { createPersona, personasQuery, updatePersona } from './api';
import { RECOMMEND_ENTRY_PATH } from './entry';
import { CountryPicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { idempotencyKeyFor, resetSetup, setupStore } from './setupStore';

/**
 * Figma REC_SETUP-005(2834:41640) 3단계: 선호 국가(#117, 시대 선택을 대체). 고르지 않아도 건너뛰기로 생성으로 넘어간다.
 * 국가를 받는 API가 아직 없어 고른 국가는 보내지 않는다(PR 요청사항). 다시 설정하기로 들어온 페르소나의 기존 시대 값은 그대로 둔다
 */
export function SetupEraPage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const queryClient = useQueryClient();
  const state = useStore(setupStore);

  const create = useMutation({
    mutationFn: () => {
      const preferences = { genreIds: state.genreIds, ottProviderIds: state.ottProviderIds, eraIds: state.eraIds };
      // 다시 설정하기는 기존 페르소나의 취향을 고친다. 새로 만들지 않는다
      if (state.editingPersonaId) return updatePersona(state.editingPersonaId, { preferences });
      return createPersona(preferences, idempotencyKeyFor(preferences));
    },
    onSuccess: async (persona) => {
      const current = queryClient.getQueryData(personasQuery.queryKey);
      if (current) queryClient.setQueryData(personasQuery.queryKey, { ...current, customPersona: persona });
      await navigate('/persona/setup/done', { replace: true, state: routeState });
      resetSetup();
    },
    onError: async (error) => {
      if (!(error instanceof ApiError) || error.code !== 'PERSONA_CUSTOM_EXISTS') return;
      await queryClient.invalidateQueries({ queryKey: personasQuery.queryKey });
      await navigate(RECOMMEND_ENTRY_PATH, { replace: true, state: routeState });
      resetSetup();
    },
  });

  if (create.isIdle && !preferenceGenreIdsSchema.safeParse(state.genreIds).success) {
    return <Navigate to="/persona/setup/genres" replace state={routeState} />;
  }

  return (
    <SetupLayout
      finishing={create.isPending || create.isSuccess}
      step={3}
      introTitle={'선호하는 국가 컨텐츠도\n놓치지 않게'}
      introDescription={'선택한 국가의 작품을 추천에 반영할게요.\n국가 선택은 아직 저장되거나 추천에 반영되지 않아요.'}
      selectionTitle="어느 나라의 컨텐츠를 즐겨 보세요?"
      selectionDescription="해당되지 않으면 건너뛰어도 좋아요"
      count={state.countryIds.length}
      error={create.isError ? errorMessage(create.error) : null}
      actions={
        <>
          <Button size="l" variant="ghost" disabled={create.isPending} onClick={() => create.mutate()}>
            건너뛰기
          </Button>
          <Button size="l" variant="tertiary" disabled={create.isPending} onClick={() => navigate('/persona/setup/genres', stepNavigation)}>
            이전
          </Button>
          <Button size="l" disabled={create.isPending} onClick={() => create.mutate()}>
            다음
          </Button>
        </>
      }
    >
      {() => <CountryPicker value={state.countryIds} onChange={(value) => setupStore.setState({ countryIds: value })} />}
    </SetupLayout>
  );
}
