import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Catalogs } from '@/app/api/contract';
import { StateView } from '@/components/molecules/StateView';
import { Stepper } from '@/components/organisms/Stepper';
import { LoadError } from '@/features/shared/LoadError';
import { catalogsQuery, personasQuery } from './api';
import styles from './SetupLayout.module.css';

export interface SetupLayoutProps {
  step: number;
  introTitle: string;
  introDescription: string;
  selectionTitle: string;
  selectionDescription: string;
  counter?: ReactNode;
  footer?: ReactNode;
  /** 방금 만든 페르소나 때문에 관리 화면으로 튕기지 않게 한다 */
  finishing?: boolean;
  children: (catalogs: Catalogs) => ReactNode;
}

/** 3단계 공통 뼈대. 커스텀이 있으면 재생성을 막고 관리로 보낸다 */
export function SetupLayout({
  step,
  introTitle,
  introDescription,
  selectionTitle,
  selectionDescription,
  counter,
  footer,
  finishing = false,
  children,
}: SetupLayoutProps) {
  const catalogs = useQuery(catalogsQuery);
  const personas = useQuery(personasQuery);
  if (personas.data?.customPersona && !finishing) return <Navigate to="/persona/manage" replace />;
  const failure = catalogs.error ?? personas.error;
  const visual = {
    glow: `/assets/figma/onboarding/step${step}-glow.svg`,
  };
  return (
    <div className={styles.page}>
      <Stepper current={step} />
      <section className={styles.card}>
        <aside className={styles.intro}>
          <div className={styles.introCopy}>
            <p className={styles.stepLabel}>
              <span>STEP</span> {step}
            </p>
            <h1>{introTitle}</h1>
            <p className={styles.introDescription}>{introDescription}</p>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <img className={styles.glow} src={visual.glow} alt="" />
          </div>
        </aside>
        <div className={styles.selection}>
          <header className={styles.selectionHeader}>
            <h2>{selectionTitle}</h2>
            <p>{selectionDescription}</p>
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
          {!failure && (counter || footer) && (
            <footer className={styles.footer}>
              <div className={styles.counter}>{counter}</div>
              {footer}
            </footer>
          )}
        </div>
      </section>
    </div>
  );
}
