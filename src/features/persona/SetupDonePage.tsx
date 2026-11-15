import { useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { Stepper } from '@/components/organisms/Stepper';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import forms from '@/features/shared/forms.module.css';
import { personasQuery } from './api';
import { RECOMMEND_ENTRY_PATH } from './entry';

export function SetupDonePage() {
  const navigate = useNavigate();
  const personas = useQuery(personasQuery);
  if (personas.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;
  if (!personas.data.customPersona) return <Navigate to={RECOMMEND_ENTRY_PATH} replace />;
  return (
    <Page title="나만의 페르소나를 만들었어요" description={personas.data.customPersona.name}>
      <Stepper current={4} />
      <div className={forms.actions}>
        <Button onClick={() => navigate('/')}>홈으로 이동</Button>
      </div>
    </Page>
  );
}
