import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { TextArea } from '@/components/molecules/TextArea';
import { Dialog } from '@/components/organisms/Dialog';
import { LoadError } from '@/features/shared/LoadError';
import { incidentsQuery, linkAlert, reviewAlert, useAdminMutation } from './api';
import type { AlertDetail } from './contract';
import { FEATURE_LABELS, INCIDENT, saveMessage, timeOf } from './labels';
import styles from './admin.module.css';

interface AlertDialogProps {
  open: boolean;
  alert: AlertDetail;
  onClose: () => void;
}

function CloseReviewForm({ alert, onClose }: Omit<AlertDialogProps, 'open'>) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const close = useAdminMutation(
    (text: string) => reviewAlert(alert.alertId, { status: 'REVIEWED', reason: text }),
    () => {
      notify('확인을 종료했어요.');
      onClose();
    },
  );
  const submit = () => {
    const text = reason.trim();
    if (!text) {
      setError('확인 사유를 입력해 주세요.');
      return;
    }
    close.mutate(text);
  };
  return (
    <>
      <p className={styles.hint}>확인 사유를 기록하고 ‘확인 완료’로 처리합니다.</p>
      <p>{`${FEATURE_LABELS[alert.feature]} · 감지 ${timeOf(alert.firedAt)}`}</p>
      <TextArea
        label="확인 사유 *"
        helper="필수 · 확인자와 시각은 자동으로 기록됩니다"
        error={error}
        value={reason}
        onChange={(event) => {
          setError(undefined);
          setReason(event.target.value);
        }}
      />
      <p className={styles.hint}>‘확인 종료’는 알림을 확인했다는 기록입니다. 감지 신호나 연결된 장애를 종료하지 않습니다.</p>
      {close.isError && (
        <p role="alert" className={styles.error}>
          {saveMessage(close.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button disabled={close.isPending} onClick={submit}>
          확인 종료
        </Button>
      </div>
    </>
  );
}

export function CloseReviewDialog({ open, alert, onClose }: AlertDialogProps) {
  return (
    <Dialog open={open} title="알림 확인 종료" onClose={onClose}>
      <CloseReviewForm alert={alert} onClose={onClose} />
    </Dialog>
  );
}

function LinkIncidentForm({ alert, onClose }: Omit<AlertDialogProps, 'open'>) {
  const incidents = useQuery(incidentsQuery);
  const [selected, setSelected] = useState<string | null>(null);
  const link = useAdminMutation(
    (incidentId: string) => linkAlert(alert.alertId, incidentId),
    () => {
      notify('장애에 연결했어요.');
      onClose();
    },
  );
  const active = incidents.data?.filter((incident) => incident.status !== 'RECOVERED') ?? [];

  return (
    <>
      <p
        className={styles.hint}
      >{`‘${FEATURE_LABELS[alert.feature]}’ 알림을 연결할 장애를 선택하세요. 여러 알림을 하나의 장애에 연결할 수 있어요.`}</p>
      {incidents.isPending && <StateView kind="loading" />}
      {incidents.isError && <LoadError error={incidents.error} onRetry={() => void incidents.refetch()} />}
      {incidents.data && active.length === 0 && <StateView kind="empty" title="진행 중인 장애가 없습니다" />}
      {active.length > 0 && (
        <fieldset className={styles.options}>
          <legend className={styles.hint}>{`진행 중인 장애 ${active.length}`}</legend>
          {active.map((incident) => (
            <label className={styles.option} key={incident.incidentId}>
              <input
                type="radio"
                name="incident"
                checked={selected === incident.incidentId}
                onChange={() => setSelected(incident.incidentId)}
              />
              <span>
                <strong>{incident.title}</strong>
                <span className={styles.hint}>{` 발생 ${timeOf(incident.occurredAt)} · ${INCIDENT[incident.status].label}`}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <p className={styles.hint}>연결하면 알림 상세의 ‘연결된 장애’와 장애 상세의 ‘연결 알림’에 함께 표시됩니다.</p>
      {link.isError && (
        <p role="alert" className={styles.error}>
          {saveMessage(link.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button disabled={!selected || link.isPending} onClick={() => selected && link.mutate(selected)}>
          연결
        </Button>
      </div>
    </>
  );
}

export function LinkIncidentDialog({ open, alert, onClose }: AlertDialogProps) {
  return (
    <Dialog open={open} title="기존 장애에 연결" onClose={onClose}>
      <LinkIncidentForm alert={alert} onClose={onClose} />
    </Dialog>
  );
}
