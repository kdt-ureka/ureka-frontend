import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate } from 'react-router-dom';
import { z } from 'zod';
import type { Catalogs, Persona, Preferences } from '@/app/api/contract';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { TextField } from '@/components/molecules/TextField';
import { DeleteConversationDialog } from '@/features/chat/DeleteConversationDialog';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { applyFieldErrors } from '@/features/shared/serverErrors';
import { personaNameSchema, preferenceGenreIdsSchema } from '@/features/validation';
import { catalogsQuery, personasQuery, updatePersona } from './api';
import { firstAvailableType, EraPicker, GenrePicker, OttPicker } from './PreferencePickers';

const nameForm = z.object({ name: personaNameSchema });

function useSavePersona() {
  const queryClient = useQueryClient();
  return (persona: Persona) => {
    const current = queryClient.getQueryData(personasQuery.queryKey);
    if (current) queryClient.setQueryData(personasQuery.queryKey, { ...current, customPersona: persona });
  };
}

function NameForm({ persona }: { persona: Persona }) {
  const save = useSavePersona();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof nameForm>, unknown, z.output<typeof nameForm>>({
    resolver: zodResolver(nameForm),
    mode: 'onBlur',
    values: { name: persona.name },
  });

  const submit = handleSubmit(async ({ name }) => {
    setFormError(null);
    try {
      save(await updatePersona(persona.personaId, { name }));
      notify('이름을 저장했어요.');
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['name'])) setFormError(errorMessage(error));
    }
  });

  return (
    <form className={forms.form} onSubmit={submit} noValidate>
      <TextField label="이름" error={errors.name?.message} {...register('name')} />
      {formError && (
        <p role="alert" className={forms.formError}>
          {formError}
        </p>
      )}
      <div className={forms.actions}>
        <Button type="submit" variant="secondary" disabled={isSubmitting}>
          이름 저장
        </Button>
      </div>
    </form>
  );
}

function PreferencesForm({ persona, catalogs }: { persona: Persona; catalogs: Catalogs }) {
  const save = useSavePersona();
  const [draft, setDraft] = useState<Preferences>(persona.preferences ?? { genreIds: [], ottProviderIds: [], eraIds: [] });
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (preferences: Preferences) => updatePersona(persona.personaId, { preferences }),
    onSuccess: (updated) => {
      save(updated);
      notify('취향을 저장했어요.');
    },
    onError: (failure) => setError(errorMessage(failure)),
  });

  const change = (patch: Partial<Preferences>) => {
    setError(null);
    setDraft((current) => ({ ...current, ...patch }));
  };

  const submit = () => {
    const parsed = preferenceGenreIdsSchema.safeParse(draft.genreIds);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    mutation.mutate(draft);
  };

  return (
    <section className={forms.section} aria-label="취향 수정">
      <h2 className={forms.sectionTitle}>이용 중인 OTT</h2>
      <OttPicker catalogs={catalogs} value={draft.ottProviderIds} onChange={(ottProviderIds) => change({ ottProviderIds })} />
      <h2 className={forms.sectionTitle}>콘텐츠 유형과 장르</h2>
      <GenrePicker
        catalogs={catalogs}
        value={draft.genreIds}
        initialExpandedId={firstAvailableType(catalogs)}
        onChange={(genreIds) => change({ genreIds })}
      />
      <h2 className={forms.sectionTitle}>작품 시기</h2>
      <EraPicker catalogs={catalogs} value={draft.eraIds} onChange={(eraIds) => change({ eraIds })} />
      {error && (
        <p role="alert" className={forms.formError}>
          {error}
        </p>
      )}
      <div className={forms.actions}>
        <Button variant="secondary" disabled={mutation.isPending} onClick={submit}>
          취향 저장
        </Button>
      </div>
    </section>
  );
}

function ConversationSection({ personaId }: { personaId: string }) {
  const [deleting, setDeleting] = useState(false);
  return (
    <section className={forms.section} aria-label="대화 관리">
      <h2 className={forms.sectionTitle}>대화</h2>
      <p className={forms.hint}>대화를 지워도 페르소나와 취향은 그대로 남아요.</p>
      <div className={forms.actions}>
        <Button variant="secondary" onClick={() => setDeleting(true)}>
          대화 삭제
        </Button>
      </div>
      <DeleteConversationDialog
        personaId={personaId}
        open={deleting}
        onClose={() => setDeleting(false)}
        onDeleted={() => notify('대화를 삭제했어요.')}
      />
    </section>
  );
}

export function PersonaManagePage() {
  const personas = useQuery(personasQuery);
  const catalogs = useQuery(catalogsQuery);

  if (personas.isPending || catalogs.isPending) return <StateView kind="loading" />;
  const failure = personas.error ?? catalogs.error;
  if (failure || !personas.data || !catalogs.data) {
    return (
      <LoadError
        error={failure}
        onRetry={() => {
          void personas.refetch();
          void catalogs.refetch();
        }}
      />
    );
  }
  const persona = personas.data.customPersona;
  if (!persona) return <Navigate to="/persona" replace />;

  return (
    <Page title="페르소나 관리">
      <NameForm persona={persona} />
      <PreferencesForm persona={persona} catalogs={catalogs.data} />
      <ConversationSection personaId={persona.personaId} />
    </Page>
  );
}
