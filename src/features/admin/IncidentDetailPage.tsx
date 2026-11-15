import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { StatusBadge } from '@/components/atoms/StatusBadge';
import { FieldRow } from '@/components/molecules/FieldRow';
import { StateView } from '@/components/molecules/StateView';
import { TextArea } from '@/components/molecules/TextArea';
import { isNotFound } from '@/features/shared/errors';
import { LoadError } from '@/features/shared/LoadError';
import { addIncidentNote, alertsQuery, incidentQuery, useAdminMutation } from './api';
import type { IncidentDetail, IncidentStatus } from './contract';
import { RecoveryDialog, StatusDialog } from './IncidentDialogs';
import { IncidentFormDialog } from './IncidentFormDialog';
import { DETECTION, FEATURE_LABELS, INCIDENT, longDate, REVIEW, saveMessage, timeOf } from './labels';
import styles from './admin.module.css';

const STEPS: Array<[IncidentStatus, string]> = [
  ['CHECKING', '문제가 어디까지 영향을 주는지 확인'],
  ['RESPONDING', '확인한 문제의 해결을 진행'],
  ['RECOVERED', '문제가 있던 기능이 다시 동작함을 확인'],
];

function Steps({ status }: { status: IncidentStatus }) {
  const current = STEPS.findIndex(([value]) => value === status);
  return (
    <ol className={styles.steps}>
      {STEPS.map(([value, description], index) => (
        <li
          key={value}
          className={index === current ? styles.stepCurrent : undefined}
          aria-current={index === current ? 'step' : undefined}
        >
          <strong>{`${index < current ? '✓ ' : ''}${INCIDENT[value].label}${index === current ? ' · 현재' : ''}`}</strong>
          <span className={styles.hint}>{description}</span>
        </li>
      ))}
    </ol>
  );
}

function NoteForm({ incidentId }: { incidentId: string }) {
  const [text, setText] = useState('');
  const save = useAdminMutation(
    (value: string) => addIncidentNote(incidentId, value),
    () => {
      setText('');
      notify('메모를 저장했어요.');
    },
  );
  return (
    <div className={styles.formGroup}>
      <TextArea
        label="메모 작성"
        placeholder="확인한 내용을 남겨 주세요"
        helper="시각이 자동으로 기록됩니다"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {save.isError && (
        <p role="alert" className={styles.error}>
          {saveMessage(save.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="secondary" disabled={save.isPending || !text.trim()} onClick={() => save.mutate(text.trim())}>
          메모 저장
        </Button>
      </div>
    </div>
  );
}

function Detail({ incident }: { incident: IncidentDetail }) {
  const [dialog, setDialog] = useState<'edit' | 'status' | 'recovery' | null>(null);
  const close = () => setDialog(null);
  const closed = incident.status === 'RECOVERED';
  const alerts = useQuery(alertsQuery);
  const linked = alerts.data?.filter((alert) => alert.incidentId === incident.incidentId) ?? [];
  const detectionCleared = !closed && linked.some((alert) => alert.detectionStatus === 'RESOLVED');
  const notes = [...incident.notes].reverse();
  const noticeLabel = incident.userNotice?.active ? '공지 중' : '공지 없음';

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.hint}>
            <Link to="/admin/incidents">장애 관리</Link> › 장애 상세
          </p>
          <h1 className={styles.title}>{incident.title}</h1>
          <div className={styles.badges}>
            <span className={styles.hint}>대응 상황</span>
            <StatusBadge tone={INCIDENT[incident.status].tone}>{INCIDENT[incident.status].label}</StatusBadge>
            <span className={styles.hint}>사용자 안내</span>
            <StatusBadge>{noticeLabel}</StatusBadge>
          </div>
        </div>
        {!closed && (
          <div className={styles.actionRow}>
            <Button variant="secondary" onClick={() => setDialog('edit')}>
              내용 수정
            </Button>
            <Button onClick={() => setDialog('recovery')}>복구 확인 후 종료</Button>
          </div>
        )}
      </header>

      <section className={styles.card} aria-labelledby="incident-status">
        <div className={styles.sectionHead}>
          <h2 id="incident-status" className={styles.sectionTitle}>
            대응 상황
          </h2>
          {!closed && (
            <Button variant="secondary" size="s" onClick={() => setDialog('status')}>
              대응 상황 수정
            </Button>
          )}
        </div>
        <Steps status={incident.status} />
        <p className={styles.hint}>‘대응 상황 수정’은 진행 기록 변경입니다. 서버를 켜거나 끄는 동작이 아닙니다.</p>
      </section>

      <div className={styles.twoColumns}>
        <section className={styles.card} aria-labelledby="incident-info">
          <h2 id="incident-info" className={styles.sectionTitle}>
            기본 정보
          </h2>
          <div className={styles.fields}>
            <FieldRow label="영향받는 기능" value={incident.features.map((feature) => FEATURE_LABELS[feature]).join(', ')} />
            <FieldRow label="확인된 영향" value={incident.impact} />
            <FieldRow label="발생 시각" value={longDate(incident.occurredAt)} />
            <FieldRow label="복구 예상 시각" value={incident.expectedRecoveryAt ? longDate(incident.expectedRecoveryAt) : '미정'} />
            <FieldRow
              label="복구 확인 시각"
              value={incident.recoveredAt ? longDate(incident.recoveredAt) : '복구 확인 후 종료할 때 기록합니다'}
            />
          </div>
        </section>

        <div className={styles.column}>
          <section className={styles.card} aria-labelledby="incident-alerts">
            <h2 id="incident-alerts" className={styles.sectionTitle}>{`연결 알림 ${linked.length}`}</h2>
            {alerts.isError && <LoadError error={alerts.error} onRetry={() => void alerts.refetch()} />}
            {alerts.data && linked.length === 0 && <p className={styles.hint}>연결된 알림이 없습니다</p>}
            <ul className={styles.list}>
              {linked.map((alert) => (
                <li key={alert.alertId}>
                  <Link to={`/admin/alerts?alert=${encodeURIComponent(alert.alertId)}`}>{FEATURE_LABELS[alert.feature]}</Link>
                  <span className={styles.hint}>{` 감지 ${timeOf(alert.firedAt)}`}</span>
                  <span className={styles.badges}>
                    <StatusBadge tone={DETECTION[alert.detectionStatus].tone}>{DETECTION[alert.detectionStatus].label}</StatusBadge>
                    <StatusBadge tone={REVIEW[alert.reviewStatus].tone}>{REVIEW[alert.reviewStatus].label}</StatusBadge>
                  </span>
                </li>
              ))}
            </ul>
            {detectionCleared && (
              <p className={styles.hint}>감지는 해제됐지만, 운영자가 복구를 확인하기 전까지 장애는 ‘대응 중’으로 유지됩니다.</p>
            )}
          </section>

          <section className={styles.card} aria-labelledby="incident-notice">
            <h2 id="incident-notice" className={styles.sectionTitle}>
              사용자 안내
            </h2>
            <div className={styles.fields}>
              <FieldRow label="공지 배너" value={noticeLabel} />
              <FieldRow label="안내 문구" value={incident.userNotice?.message ?? '없음'} />
            </div>
            <p className={styles.hint}>공지를 켜면 사용자 화면 상단에 배너가 나옵니다. ‘내용 수정’에서 켜고 끌 수 있습니다.</p>
          </section>
        </div>
      </div>

      <section className={styles.card} aria-labelledby="incident-timeline">
        <h2 id="incident-timeline" className={styles.sectionTitle}>
          조치 메모
        </h2>
        <NoteForm incidentId={incident.incidentId} />
        <ol className={styles.list}>
          {notes.map((note) => (
            <li key={note.noteId}>
              <span className={styles.hint}>{longDate(note.createdAt)}</span>
              <span>{note.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <IncidentFormDialog open={dialog === 'edit'} incident={incident} onClose={close} />
      <StatusDialog open={dialog === 'status'} incident={incident} onClose={close} />
      <RecoveryDialog open={dialog === 'recovery'} incident={incident} onClose={close} />
    </div>
  );
}

export function IncidentDetailPage() {
  const { incidentId = '' } = useParams();
  const navigate = useNavigate();
  const incident = useQuery(incidentQuery(incidentId));
  if (incident.isPending) return <StateView kind="loading" />;
  if (incident.isError) {
    if (isNotFound(incident.error)) {
      return (
        <StateView kind="empty" title="장애를 찾을 수 없어요" actionLabel="장애 목록으로" onAction={() => navigate('/admin/incidents')} />
      );
    }
    return <LoadError error={incident.error} onRetry={() => void incident.refetch()} />;
  }
  return <Detail incident={incident.data} />;
}
