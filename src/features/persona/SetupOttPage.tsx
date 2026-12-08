import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { CONVERSATION_ENTRY, conversationPath, multiChatEnabled } from '@/features/chat/conversationRoutes';
import { Button } from '@/components/atoms/Button';
import { OttPicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { resetSetup, setupStore } from './setupStore';

export function SetupOttPage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const ottProviderIds = useStore(setupStore, (state) => state.ottProviderIds);
  const noOttSelected = useStore(setupStore, (state) => state.noOttSelected);
  const editingPersonaId = useStore(setupStore, (state) => state.editingPersonaId);
  // Step 01은 필수 수집 항목이다. OTT나 ‘이용중인 OTT가 없어요’ 중 하나는 골라야 넘어간다(#85 리뷰)
  const picked = ottProviderIds.length > 0 || noOttSelected;

  function goBack() {
    if (editingPersonaId) {
      resetSetup();
      const returnId = routeState?.returnConversationId;
      const target = multiChatEnabled()
        ? typeof returnId === 'string'
          ? conversationPath(returnId)
          : CONVERSATION_ENTRY
        : `/chat/${encodeURIComponent(editingPersonaId)}`;
      void navigate(target, { replace: true });
      return;
    }
    void navigate('/');
  }

  return (
    <SetupLayout
      step={1}
      introTitle="AI페르소나 시작하기"
      introDescription={'구독 중인 OTT를 알려주시면\n그 안에서 지금 바로 볼 수 있는 작품만\n골라서 추천해 드려요.'}
      selectionTitle="지금 이용 중인 OTT를 골라주세요"
      selectionDescription="이용 중인 서비스를 모두 선택해주세요 · 여러 개 선택 가능"
      count={ottProviderIds.length}
      actions={
        <>
          <Button size="l" variant="ghost" onClick={goBack}>
            이전
          </Button>
          <Button
            size="l"
            disabled={!picked}
            onClick={() => {
              setupStore.setState({ ottConfirmed: true });
              void navigate('/persona/setup/genres', stepNavigation);
            }}
          >
            다음
          </Button>
        </>
      }
    >
      {(catalogs) => (
        <OttPicker
          catalogs={catalogs}
          value={ottProviderIds}
          onChange={(value) => setupStore.setState({ ottProviderIds: value, noOttSelected: false })}
          noOtt={{
            selected: noOttSelected,
            onClick: () => setupStore.setState((state) => ({ ottProviderIds: [], noOttSelected: !state.noOttSelected })),
          }}
        />
      )}
    </SetupLayout>
  );
}
