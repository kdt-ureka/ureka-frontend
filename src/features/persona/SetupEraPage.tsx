import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { ApiError } from '@/app/api/ApiError';
import { Button } from '@/components/atoms/Button';
import { errorMessage } from '@/features/shared/errors';
import { createPersona, personasQuery, updatePersona } from './api';
import { RECOMMEND_ENTRY_PATH } from './entry';
import { ANY_COUNTRY_ID, CountryPicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { idempotencyKeyFor, resetSetup, setupStore } from './setupStore';

/**
 * Figma REC_SETUP-005(2834:41640) 3단계: 선호 국가(#117, 시대 선택을 대체).
 * PD 이슈 #163: 고르지 않아도 완료할 수 있다. 버튼은 이전 · 완료(건너뛰기 없음).
 */
export function SetupEraPage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const queryClient = useQueryClient();
  const state = useStore(setupStore);

  const create = useMutation({
    mutationFn: () => {
      const preferences = {
        genreIds: state.genreIds,
        ottProviderIds: state.ottProviderIds,
        countryCodes: state.countryIds.filter((id) => id !== ANY_COUNTRY_ID),
      };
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

  // 새로고침으로 앞 단계 선택이 사라졌으면 1단계부터 다시 밟는다. 고른 게 없어도 넘어온 단계는 지나간 것으로 본다
  if (create.isIdle && !state.ottConfirmed) {
    return <Navigate to="/persona/setup/ott" replace state={routeState} />;
  }

  return (
    <SetupLayout
      finishing={create.isPending || create.isSuccess}
      step={3}
      introTitle={'선호하는 국가의 컨텐츠도\n놓치지 않게'}
      introDescription="선택한 국가의 작품을 추천에 반영할게요"
      selectionTitle="어느 나라의 컨텐츠를 즐겨 보세요?"
      selectionDescription="해당되지 않으면 건너뛰어도 좋아요"
      count={state.countryIds.length}
      error={create.isError ? errorMessage(create.error) : null}
      actions={
        <>
          <Button size="l" variant="tertiary" disabled={create.isPending} onClick={() => navigate('/persona/setup/genres', stepNavigation)}>
            이전
          </Button>
          <Button size="l" disabled={create.isPending} onClick={() => create.mutate()}>
            완료
          </Button>
        </>
      }
    >
      {(catalogs) => (
        <CountryPicker
          countries={catalogs.countries}
          value={state.countryIds}
          onChange={(value) => setupStore.setState({ countryIds: value })}
        />
      )}
    </SetupLayout>
  );
}
