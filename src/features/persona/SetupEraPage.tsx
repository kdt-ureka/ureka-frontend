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
      introTitle={'조금만 더\n알려주세요'}
      introDescription={'빼고 싶은 장르와 즐겨 보는 시기를 알려주시면\n추천이 더 정확해져요. 건너뛰어도 괜찮아요.'}
      selectionTitle="선호하는 국가의 작품이 있나요?"
      selectionDescription="여러 개 선택"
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
