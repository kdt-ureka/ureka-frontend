import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { ApiError } from '@/app/api/ApiError';
import { Button } from '@/components/atoms/Button';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { preferenceGenreIdsSchema } from '@/features/validation';
import { createPersona, personasQuery } from './api';
import { EraPicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { idempotencyKeyFor, resetSetup, setupStore } from './setupStore';

export function SetupEraPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const state = useStore(setupStore);

  const create = useMutation({
    mutationFn: (eraIds: string[]) => {
      const preferences = { genreIds: state.genreIds, ottProviderIds: state.ottProviderIds, eraIds };
      return createPersona(preferences, idempotencyKeyFor(preferences));
    },
    onSuccess: async (persona) => {
      const current = queryClient.getQueryData(personasQuery.queryKey);
      if (current) queryClient.setQueryData(personasQuery.queryKey, { ...current, customPersona: persona });
      await navigate('/persona/setup/done', { replace: true });
      resetSetup();
    },
    onError: async (error) => {
      if (!(error instanceof ApiError) || error.code !== 'PERSONA_CUSTOM_EXISTS') return;
      await queryClient.invalidateQueries({ queryKey: personasQuery.queryKey });
      await navigate('/persona/manage', { replace: true });
      resetSetup();
    },
  });

  if (create.isIdle && !preferenceGenreIdsSchema.safeParse(state.genreIds).success) {
    return <Navigate to="/persona/setup/genres" replace />;
  }

  return (
    <SetupLayout
      finishing={create.isPending || create.isSuccess}
      step={3}
      introTitle={'조금만 더\n알려주세요'}
      introDescription={'빼고 싶은 장르와 즐겨 보는 시기를 알려주시면\n추천이 더 정확해져요. 건너뛰어도 괜찮아요.'}
      selectionTitle="주로 어느 시기의 작품을 보나요?"
      selectionDescription="여러 개 선택"
      counter={<span className={state.eraIds.length ? 'selectedCount' : undefined}>{state.eraIds.length}개 선택됨</span>}
      footer={
        <div className={forms.actions}>
          <Button size="l" variant="ghost" disabled={create.isPending} onClick={() => create.mutate([])}>
            건너뛰기
          </Button>
          <Button size="l" variant="secondary" disabled={create.isPending} onClick={() => navigate('/persona/setup/genres')}>
            이전
          </Button>
          <Button size="l" disabled={create.isPending} onClick={() => create.mutate(state.eraIds)}>
            다음
          </Button>
        </div>
      }
    >
      {(catalogs) => (
        <div>
          <EraPicker catalogs={catalogs} value={state.eraIds} onChange={(value) => setupStore.setState({ eraIds: value })} />
          {create.isError && (
            <p role="alert" className={forms.formError}>
              {errorMessage(create.error)}
            </p>
          )}
        </div>
      )}
    </SetupLayout>
  );
}
