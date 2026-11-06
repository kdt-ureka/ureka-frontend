import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { Button } from '@/components/atoms/Button';
import forms from '@/features/shared/forms.module.css';
import { preferenceGenreIdsSchema } from '@/features/validation';
import { GenrePicker } from './PreferencePickers';
import { SetupLayout } from './SetupLayout';
import { setupStore } from './setupStore';

export function SetupGenresPage() {
  const navigate = useNavigate();
  const genreIds = useStore(setupStore, (state) => state.genreIds);
  const ottConfirmed = useStore(setupStore, (state) => state.ottConfirmed);
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    const parsed = preferenceGenreIdsSchema.safeParse(genreIds);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    void navigate('/persona/setup/era');
  };

  if (!ottConfirmed) return <Navigate to="/persona/setup/ott" replace />;

  return (
    <SetupLayout
      step={2}
      introTitle={'즐겨 보는 콘텐츠를\n알려주세요'}
      introDescription={'보는 콘텐츠를 누르고 좋아하는 장르를 골라주세요.\n나중에 언제든 바꿀 수 있어요.'}
      selectionTitle="어떤 콘텐츠를 즐겨 보나요?"
      selectionDescription="눌러서 세부 장르를 골라주세요"
      counter={<span className={genreIds.length ? 'selectedCount' : undefined}>{genreIds.length}개 선택됨</span>}
      footer={
        <div className={forms.actions}>
          <Button size="l" variant="secondary" onClick={() => navigate('/persona/setup/ott')}>
            이전
          </Button>
          <Button size="l" onClick={next}>
            다음
          </Button>
        </div>
      }
    >
      {(catalogs) => (
        <div>
          <GenrePicker
            catalogs={catalogs}
            value={genreIds}
            onChange={(value) => {
              setError(null);
              setupStore.setState({ genreIds: value });
            }}
          />
          {error && (
            <p role="alert" className={forms.formError}>
              {error}
            </p>
          )}
        </div>
      )}
    </SetupLayout>
  );
}
