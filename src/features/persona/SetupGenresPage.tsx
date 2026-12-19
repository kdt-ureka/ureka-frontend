import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { Button } from '@/components/atoms/Button';
import { GenrePicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { setupStore } from './setupStore';

export function SetupGenresPage() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const stepNavigation = { state: routeState, replace: typeof routeState?.recommendationPrompt === 'string' };
  const genreIds = useStore(setupStore, (state) => state.genreIds);
  const ottConfirmed = useStore(setupStore, (state) => state.ottConfirmed);

  /** PD 이슈 #163: 장르는 1개만 골라도, 하나도 고르지 않아도 넘어간다. 건너뛰면 고르지 않은 것으로 한다 */
  const next = (skip: boolean) => {
    if (skip) setupStore.setState({ genreIds: [] });
    void navigate('/persona/setup/era', stepNavigation);
  };

  if (!ottConfirmed) return <Navigate to="/persona/setup/ott" replace state={routeState} />;

  return (
    <SetupLayout
      step={2}
      introTitle={'내 취향에서\n시작하는 추천'}
      introDescription={'즐겨 보는 장르를 기억해 둘게요\n다음번엔 다시 설명하지 않아도 돼요'}
      selectionTitle="어떤 장르를 좋아하세요?"
      selectionDescription="눌러서 세부 장르를 골라주세요"
      count={genreIds.length}
      actions={
        <>
          {/* Figma 7567:135471: 건너뛰기 · 이전 · 다음 */}
          <Button size="l" variant="ghost" onClick={() => next(true)}>
            건너뛰기
          </Button>
          <Button size="l" variant="tertiary" onClick={() => navigate('/persona/setup/ott', stepNavigation)}>
            이전
          </Button>
          <Button size="l" onClick={() => next(false)}>
            다음
          </Button>
        </>
      }
    >
      {(catalogs) => (
        <GenrePicker
          catalogs={catalogs}
          value={genreIds}
          rule={null}
          allowSelectAll
          onChange={(value) => setupStore.setState({ genreIds: value })}
        />
      )}
    </SetupLayout>
  );
}
