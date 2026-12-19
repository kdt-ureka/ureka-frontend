import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useStore } from 'zustand';
import type { Catalogs } from '@/app/api/contract';
import { Icon } from '@/components/atoms/Icon';
import { StateView } from '@/components/molecules/StateView';
import { Stepper } from '@/components/organisms/Stepper';
import { errorMessage } from '@/features/shared/errors';
import { LoadError } from '@/features/shared/LoadError';
import { cx } from '@/lib/cx';
import { catalogsQuery, personasQuery } from './api';
import { useCloseOnboarding } from './closeOnboarding';
import { memberRecommendTarget } from './entry';
import { setupStore } from './setupStore';
import styles from './SetupLayout.module.css';

export interface SetupLayoutProps {
  step: number;
  introTitle: string;
  introDescription: string;
  selectionTitle: string;
  selectionDescription: string;
  /** 지금까지 고른 개수. 1개 이상이면 브랜드 색으로 보인다 */
  count?: number;
  /** 이전·다음 같은 버튼 묶음 */
  actions?: ReactNode;
  /** 다음으로 못 넘어간 이유. 선택 목록 아래에 보인다 */
  error?: string | null;
  /** 방금 만든 페르소나 때문에 채팅으로 튕기지 않게 한다 */
  finishing?: boolean;
  children: (catalogs: Catalogs) => ReactNode;
}

/** 3단계 공통 뼈대(Figma REC_SETUP Onboarding card). 커스텀이 있으면 다시 설정하기로 들어온 때만 보이고, 아니면 그 채팅으로 보낸다 */
export function SetupLayout({
  step,
  introTitle,
  introDescription,
  selectionTitle,
  selectionDescription,
  count,
  actions,
  error,
  finishing = false,
  children,
}: SetupLayoutProps) {
  const { state } = useLocation();
  const catalogs = useQuery(catalogsQuery);
  const personas = useQuery(personasQuery);
  const editing = useStore(setupStore, (state) => state.editingPersonaId !== null);
  const { close, closing, error: closeError } = useCloseOnboarding();
  if (personas.data?.customPersona && !finishing && !closing && !editing)
    return <Navigate to={memberRecommendTarget(personas.data)} replace state={state} />;
  const failure = catalogs.error ?? personas.error;
  const message = error ?? (closeError ? errorMessage(closeError) : null);
  return (
    <div className={styles.page}>
      <Stepper current={step} />
      <div className={styles.stage}>
        <section className={styles.card}>
          {/* PD 이슈 #163 · Figma 7567:135504: 카드 오른쪽 위 닫기(icon/close L · 원형 40) */}
          <button type="button" className={styles.close} aria-label="온보딩 닫기" disabled={closing} onClick={close}>
            <Icon name="close" size="l" circle />
          </button>
          <aside className={styles.intro}>
            <span className={styles.glow} aria-hidden="true" />
            <div className={styles.introCopy}>
              <h1 className={styles.introTitle}>{introTitle}</h1>
              <p className={styles.introDescription}>{introDescription}</p>
            </div>
          </aside>
          <div className={styles.selection}>
            {/* PD 리뷰(#120): STEP은 오른쪽 선택 칸 맨 위 */}
            <p className={styles.stepLabel}>STEP {step}</p>
            <header className={styles.selectionHeader}>
              <h2 className={styles.selectionTitle}>{selectionTitle}</h2>
              <p className={styles.selectionDescription}>{selectionDescription}</p>
            </header>
            <div className={styles.content}>
              {failure && (
                <LoadError
                  error={failure}
                  onRetry={() => {
                    void catalogs.refetch();
                    void personas.refetch();
                  }}
                />
              )}
              {!failure && (!catalogs.data || !personas.data) && <StateView kind="loading" />}
              {!failure && catalogs.data && personas.data && children(catalogs.data)}
            </div>
            {/* 목록이 길어 스크롤돼도 보이도록 버튼 바로 위에 둔다 */}
            {!failure && message && (
              <p role="alert" className={styles.error}>
                {message}
              </p>
            )}
            {!failure && (count !== undefined || actions) && (
              <footer className={styles.footer}>
                {count !== undefined && (
                  <p className={cx(styles.counter, count > 0 && styles.counterActive)}>
                    <span className={styles.counterNumber}>{count}</span> 개 선택됨
                  </p>
                )}
                <div className={styles.actions}>{actions}</div>
              </footer>
            )}
          </div>
        </section>
        {/* Figma eureka_typing 240×233. 카드 왼쪽 아래 밖으로 걸쳐 놓인다.
            #130: PD 원본 ureka_typing_v3(3초)를 2배 크기(480)로 줄이고, 끝난 뒤 800ms 쉬었다 다시 재생하도록 마지막 장면을 800ms 늘렸다(무한 반복) */}
        <img className={styles.character} src="/assets/figma/onboarding/typing.webp" alt="" aria-hidden="true" />
        {/* PD 이슈 #163 · Figma 7595:135625: 캐릭터 옆 말풍선 */}
        <p className={styles.bubble}>취향을 알려주실수록, 더 잘 맞는 작품을 찾아드려요!</p>
      </div>
    </div>
  );
}
