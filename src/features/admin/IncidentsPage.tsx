import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { StatusBadge } from '@/components/atoms/StatusBadge';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { incidentsQuery } from './api';
import { IncidentFormDialog } from './IncidentFormDialog';
import { INCIDENT, shortDate } from './labels';
import styles from './admin.module.css';

type Filter = 'ALL' | 'ACTIVE' | 'CLOSED';

export function IncidentsPage() {
  const navigate = useNavigate();
  const incidents = useQuery(incidentsQuery);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [creating, setCreating] = useState(false);
  const all = incidents.data ?? [];
  const active = all.filter((incident) => incident.status !== 'RECOVERED');
  const closed = all.filter((incident) => incident.status === 'RECOVERED');
  const visible = { ALL: all, ACTIVE: active, CLOSED: closed }[filter];
  const filters: Array<[Filter, string]> = [
    ['ALL', `전체 ${all.length}`],
    ['ACTIVE', `진행 중 ${active.length}`],
    ['CLOSED', `종료 ${closed.length}`],
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>장애 관리</h1>
          <p className={styles.lead}>
            운영자가 확인한 영향과 대응·복구 과정을 기록합니다. 알림 없이 직접 발견한 문제도 등록할 수 있습니다.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>장애 등록</Button>
      </header>
      {incidents.isPending && <StateView kind="loading" />}
      {incidents.isError && <LoadError error={incidents.error} onRetry={() => void incidents.refetch()} />}
      {incidents.data && (
        <section className={styles.card} aria-label="장애 목록">
          <div className={styles.filters}>
            {filters.map(([key, label]) => (
              <Chip key={key} state={filter === key ? 'selected' : 'default'} onClick={() => setFilter(key)}>
                {label}
              </Chip>
            ))}
          </div>
          {visible.length === 0 ? (
            <StateView kind="empty" title="장애 기록이 없습니다" />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">제목</th>
                    <th scope="col">대응 상황</th>
                    <th scope="col">발생 시각</th>
                    <th scope="col">복구 시각</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((incident) => (
                    <tr key={incident.incidentId}>
                      <td>
                        <button
                          type="button"
                          className={styles.rowButton}
                          onClick={() => void navigate(`/admin/incidents/${encodeURIComponent(incident.incidentId)}`)}
                        >
                          {incident.title}
                        </button>
                      </td>
                      <td>
                        <StatusBadge tone={INCIDENT[incident.status].tone}>{INCIDENT[incident.status].label}</StatusBadge>
                      </td>
                      <td>{shortDate(incident.occurredAt)}</td>
                      <td>{incident.recoveredAt ? shortDate(incident.recoveredAt) : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <IncidentFormDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
