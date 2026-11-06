import { useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { Button } from '@/components/atoms/Button';
import forms from '@/features/shared/forms.module.css';
import { OttPicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { setupStore } from './setupStore';

export function SetupOttPage() {
  const navigate = useNavigate();
  const ottProviderIds = useStore(setupStore, (state) => state.ottProviderIds);
  return (
    <SetupLayout
      step={1}
      introTitle="AI페르소나 시작하기"
      introDescription={'구독 중인 OTT를 알려주시면\n그 안에서 지금 바로 볼 수 있는 작품만\n골라서 추천해 드려요.'}
      selectionTitle="지금 이용 중인 OTT를 골라주세요"
      selectionDescription="이용 중인 서비스를 모두 선택해주세요 · 여러 개 선택 가능"
      counter={<>{ottProviderIds.length}개 선택됨</>}
      footer={
        <div className={forms.actions}>
          <Button size="l" variant="secondary" onClick={() => navigate('/persona')}>
            이전
          </Button>
          <Button
            size="l"
            onClick={() => {
              setupStore.setState({ ottConfirmed: true });
              void navigate('/persona/setup/genres');
            }}
          >
            다음
          </Button>
        </div>
      }
    >
      {(catalogs) => (
        <OttPicker catalogs={catalogs} value={ottProviderIds} onChange={(value) => setupStore.setState({ ottProviderIds: value })} />
      )}
    </SetupLayout>
  );
}
