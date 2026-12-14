import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { StatusBadge } from '@/components/atoms/StatusBadge';
import { StateView } from '@/components/molecules/StateView';
import { FieldRow } from '@/components/molecules/FieldRow';
import { LoadError } from '@/features/shared/LoadError';
import { alertQuery, alertsQuery, incidentQuery, incidentsQuery, reviewAlert, useAdminMutation } from './api';
import { CloseReviewDialog, LinkIncidentDialog } from './AlertDialogs';
import type { AlertDetail, AlertSummary, ReviewStatus } from './contract';
import { IncidentFormDialog } from './IncidentFormDialog';
import { DETECTION, FEATURE_LABELS, INCIDENT, longDate, REVIEW, saveMessage, shortDate, timeOf } from './labels';
import styles from './admin.module.css';

type Filter = 'ALL' | ReviewStatus;

const REVIEW_NOTE = '‘확인 종료’는 알림을 확인했다는 기록입니다. 감지 신호나 연결된 장애를 종료하지 않습니다.';

function Summary() {
  const alerts = useQuery(alertsQuery);
  const incidents = useQuery(incidentsQuery);
  const unreviewed = alerts.data?.filter((alert) => alert.reviewStatus === 'UNREVIEWED') ?? [];
  const unknown = alerts.data?.filter((alert) => alert.detectionStatus === 'UNKNOWN') ?? [];
  const active = incidents.data?.filter((incident) => incident.status !== 'RECOVERED') ?? [];
  const oldest = unreviewed.map((alert) => alert.firedAt).sort()[0];
  const count = (status: string) => active.filter((incident) => incident.status === status).length;

  const cards = [
    {
      label: '미확인 알림',
      value: unreviewed.length,
      hint: oldest ? `가장 오래된 미확인 알림 ${timeOf(oldest)} 감지` : '미확인 알림이 없습니다',
    },
    { label: '진행 중 장애', value: active.length, hint: `확인 중 ${count('CHECKING')} · 대응 중 ${count('RESPONDING')}` },
    {
      label: '확인 불가 신호',
      value: unknown.length,
      hint: unknown[0] ? `${FEATURE_LABELS[unknown[0].feature]} · ${timeOf(unknown[0].firedAt)} 감지` : '확인 불가 신호가 없습니다',
    },
  ];

  if (!alerts.data || !incidents.data) return null;
  return (
    <div className={styles.summary}>
      {cards.map((card) => (
        <section className={styles.card} role="group" aria-label={card.label} key={card.label}>
          <h2 className={styles.cardLabel}>{card.label}</h2>
          <strong className={styles.cardValue}>{card.value}</strong>
          <p className={styles.hint}>{card.hint}</p>
        </section>
      ))}
    </div>
  );
}

function Badge({ tone, label }: { tone?: 'danger' | 'warning' | 'success' | 'info' | 'neutral'; label: string }) {
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}

function AlertActions({ alert }: { alert: AlertDetail }) {
  const [dialog, setDialog] = useState<'create' | 'link' | 'close' | null>(null);
  const close = () => setDialog(null);
  const begin = useAdminMutation(
    () => reviewAlert(alert.alertId, { status: 'IN_REVIEW' }),
    () => notify('알림 확인을 시작했어요.'),
  );

  return (
    <div className={styles.actions}>
      {!alert.incidentId && (
        <div className={styles.actionRow}>
          <Button variant="tertiary" onClick={() => setDialog('create')}>
            장애 등록
          </Button>
          <Button variant="tertiary" onClick={() => setDialog('link')}>
            기존 장애에 연결
          </Button>
        </div>
      )}
      {alert.reviewStatus === 'UNREVIEWED' && (
        <Button variant="tertiary" disabled={begin.isPending} onClick={() => begin.mutate()}>
          확인 시작
        </Button>
      )}
      {begin.isError && (
        <p className={styles.error} role="alert">
          {saveMessage(begin.error)}
        </p>
      )}
      {alert.reviewStatus !== 'REVIEWED' && (
        <Button variant="ghost" onClick={() => setDialog('close')}>
          확인 종료
        </Button>
      )}
      <p className={styles.hint}>{REVIEW_NOTE}</p>
      <IncidentFormDialog open={dialog === 'create'} alert={alert} onClose={close} />
      <LinkIncidentDialog open={dialog === 'link'} alert={alert} onClose={close} />
      <CloseReviewDialog open={dialog === 'close'} alert={alert} onClose={close} />
    </div>
  );
}

function LinkedIncident({ incidentId }: { incidentId: string }) {
  const incident = useQuery(incidentQuery(incidentId));
  if (!incident.data) return <span>{incident.isError ? '불러오지 못했습니다' : '불러오는 중'}</span>;
  return (
    <span className={styles.badges}>
      <Link to={`/admin/incidents/${encodeURIComponent(incidentId)}`}>{incident.data.title}</Link>
      <Badge {...INCIDENT[incident.data.status]} />
    </span>
  );
}

function AlertPanel({ alertId }: { alertId: string }) {
  const alert = useQuery(alertQuery(alertId));
  return (
    <aside className={styles.panel} aria-label="알림 상세">
      {alert.isPending && <StateView kind="loading" />}
      {alert.isError && <LoadError error={alert.error} onRetry={() => void alert.refetch()} />}
      {alert.data && (
        <>
          <div>
            <p className={styles.hint}>알림 상세</p>
            <h2 className={styles.panelTitle}>{FEATURE_LABELS[alert.data.feature]}</h2>
            <div className={styles.badges}>
              <span className={styles.hint}>감지 상태</span>
              <Badge {...DETECTION[alert.data.detectionStatus]} />
              <span className={styles.hint}>운영자 확인</span>
              <Badge {...REVIEW[alert.data.reviewStatus]} />
            </div>
          </div>
          <div className={styles.fields}>
            <FieldRow label="감지 시각" value={longDate(alert.data.firedAt)} />
            <FieldRow label="해제 시각" value={alert.data.resolvedAt ? longDate(alert.data.resolvedAt) : '해제 전'} />
            <FieldRow label="식별값" value={alert.data.fingerprint} />
            {alert.data.environment && <FieldRow label="환경" value={alert.data.environment} />}
            {alert.data.evidenceSummary && <FieldRow label="감지 근거" value={alert.data.evidenceSummary} />}
            {alert.data.reviewer && <FieldRow label="확인자" value={alert.data.reviewer} />}
            <div className={styles.linkedRow}>
              <span className={styles.hint}>연결된 장애</span>
              {alert.data.incidentId ? <LinkedIncident incidentId={alert.data.incidentId} /> : <span>없음</span>}
            </div>
            <FieldRow label="확인 사유" value={alert.data.reason ?? '아직 확인하지 않았습니다'} />
          </div>
          <AlertActions key={alert.data.reviewStatus} alert={alert.data} />
        </>
      )}
    </aside>
  );
}

function AlertRow({ alert, selected, onSelect }: { alert: AlertSummary; selected: boolean; onSelect: () => void }) {
  return (
    <tr className={selected ? styles.selected : undefined}>
      <td>
        <button type="button" className={styles.rowButton} aria-current={selected || undefined} onClick={onSelect}>
          {FEATURE_LABELS[alert.feature]}
        </button>
      </td>
      <td>
        <Badge {...DETECTION[alert.detectionStatus]} />
      </td>
      <td>
        <Badge {...REVIEW[alert.reviewStatus]} />
      </td>
      <td>{shortDate(alert.firedAt)}</td>
    </tr>
  );
}

export function AlertsPage() {
  const alerts = useQuery(alertsQuery);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [params, setParams] = useSearchParams();
  const all = alerts.data ?? [];
  const visible = filter === 'ALL' ? all : all.filter((alert) => alert.reviewStatus === filter);
  const requested = params.get('alert');
  const selectedId = visible.some((alert) => alert.alertId === requested) ? requested : visible[0]?.alertId;
  const count = (status: ReviewStatus) => all.filter((alert) => alert.reviewStatus === status).length;
  const filters: Array<[Filter, string]> = [
    ['ALL', `전체 ${all.length}`],
    ['UNREVIEWED', `미확인 ${count('UNREVIEWED')}`],
    ['IN_REVIEW', '확인 중 ' + count('IN_REVIEW')],
    ['REVIEWED', `확인 완료 ${count('REVIEWED')}`],
  ];
  const updatedAt = alerts.dataUpdatedAt ? longDate(new Date(alerts.dataUpdatedAt).toISOString()) : null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>감지 알림</h1>
          <p className={styles.lead}>시스템이 발견한 문제 신호입니다. 실제 영향이 있으면 장애로 등록하거나 기존 장애에 연결하세요.</p>
        </div>
        {updatedAt && <p className={styles.hint}>{`마지막 확인 ${updatedAt} (KST)`}</p>}
      </header>
      <Summary />
      {alerts.isPending && <StateView kind="loading" />}
      {alerts.isError && <LoadError error={alerts.error} onRetry={() => void alerts.refetch()} />}
      {alerts.data && (
        <div className={styles.split}>
          <section className={styles.card} aria-label="알림 목록">
            <div className={styles.filters}>
              {filters.map(([key, label]) => (
                <Chip key={key} state={filter === key ? 'selected' : 'default'} onClick={() => setFilter(key)}>
                  {label}
                </Chip>
              ))}
            </div>
            {visible.length === 0 ? (
              <StateView kind="empty" title={filter === 'ALL' ? '감지된 알림이 없습니다' : '이 상태의 알림이 없습니다'} />
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">대상 기능</th>
                      <th scope="col">감지 상태</th>
                      <th scope="col">운영자 확인</th>
                      <th scope="col">감지 시각</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((alert) => (
                      <AlertRow
                        key={alert.alertId}
                        alert={alert}
                        selected={alert.alertId === selectedId}
                        onSelect={() => setParams({ alert: alert.alertId }, { replace: true })}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {selectedId && <AlertPanel key={selectedId} alertId={selectedId} />}
        </div>
      )}
    </div>
  );
}
