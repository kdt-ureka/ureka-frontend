import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { Button } from '@/components/atoms/Button';
import { OttPicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { setupStore } from './setupStore';

export function SetupOttPage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const ottProviderIds = useStore(setupStore, (state) => state.ottProviderIds);
  const noOttSelected = useStore(setupStore, (state) => state.noOttSelected);

  /** PD 이슈 #163: 세 단계 모두 선택 사항이다. 건너뛰면 이 단계는 고르지 않은 것으로 하고 다음 단계로 간다 */
  function next(skip: boolean) {
    setupStore.setState(skip ? { ottProviderIds: [], noOttSelected: false, ottConfirmed: true } : { ottConfirmed: true });
    void navigate('/persona/setup/genres', stepNavigation);
  }

  return (
    <SetupLayout
      step={1}
      introTitle={'오늘의 컨텐츠 한 편,\n어디서 찾아볼까요?'}
      introDescription={'관심있는 OTT에서 볼 수 있는 작품들을 \n추천해 드려요!'}
      selectionTitle="어느 OTT의 컨텐츠를 추천받고 싶나요?"
      selectionDescription="원하는 OTT를 모두 골라주세요. 구독 중이 아니어도 선택할 수 있어요."
      count={ottProviderIds.length}
      actions={
        <>
          {/* Figma 7567:135453: 건너뛰기 · 다음. 닫기는 카드 오른쪽 위 X */}
          <Button size="l" variant="ghost" onClick={() => next(true)}>
            건너뛰기
          </Button>
          <Button size="l" onClick={() => next(false)}>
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
