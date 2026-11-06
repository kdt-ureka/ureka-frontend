import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { notify } from '@/app/notice';
import { returnState } from '@/app/returnPath';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import type { Persona } from '@/app/api/contract';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import forms from '@/features/shared/forms.module.css';
import { personasQuery } from './api';
import styles from './PersonaSelectPage.module.css';

function PersonaCard({ persona, children }: { persona: Persona; children?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <article className={styles.card}>
      <h2 className={styles.name}>{persona.name}</h2>
      {persona.description && <p className={forms.hint}>{persona.description}</p>}
      <div className={forms.actions}>
        <Button onClick={() => navigate(`/chat/${encodeURIComponent(persona.personaId)}`)}>{`${persona.name}와 대화하기`}</Button>
        {children}
      </div>
    </article>
  );
}

export function PersonaSelectPage() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const personas = useQuery(personasQuery);

  const startCustom = () => {
    if (status !== 'member') {
      notify('로그인하면 나만의 AI 페르소나를 만들 수 있어요.');
      void navigate('/login', { state: returnState('/persona') });
      return;
    }
    void navigate('/persona/setup/ott');
  };

  return (
    <Page title="AI 페르소나 선택" description="어떤 페르소나에게 추천받을까요?">
      {personas.isPending && <StateView kind="loading" />}
      {personas.isError && <LoadError error={personas.error} onRetry={() => void personas.refetch()} />}
      {personas.data && (
        <div className={styles.list}>
          {personas.data.customPersona ? (
            <PersonaCard persona={personas.data.customPersona}>
              <Button variant="secondary" onClick={() => navigate('/persona/manage')}>
                페르소나 관리
              </Button>
            </PersonaCard>
          ) : (
            <article className={styles.card}>
              <h2 className={styles.name}>커스텀 AI 페르소나</h2>
              <p className={forms.hint}>내 취향을 알려주면 나에게 맞춰 추천해요.</p>
              <div className={forms.actions}>
                <Button onClick={startCustom}>나만의 페르소나 만들기</Button>
              </div>
            </article>
          )}
          {personas.data.systemPersonas.map((persona) => (
            <PersonaCard key={persona.personaId} persona={persona}>
              <Button variant="secondary" onClick={() => navigate(`/persona/${encodeURIComponent(persona.personaId)}/recommend`)}>
                장르로 추천받기
              </Button>
            </PersonaCard>
          ))}
        </div>
      )}
    </Page>
  );
}
