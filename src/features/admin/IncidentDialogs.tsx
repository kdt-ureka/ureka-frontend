import { useState } from 'react';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { TextArea } from '@/components/molecules/TextArea';
import { TextField } from '@/components/molecules/TextField';
import { Dialog } from '@/components/organisms/Dialog';
import { changeIncidentStatus, recoverIncident, useAdminMutation } from './api';
import type { IncidentDetail, IncidentStatus } from './contract';
import { FEATURE_LABELS, fromLocalInput, INCIDENT, saveMessage, toLocalInput } from './labels';
import styles from './admin.module.css';

interface IncidentDialogProps {
  open: boolean;
  incident: IncidentDetail;
  onClose: () => void;
}

type OpenStatus = Exclude<IncidentStatus, 'RECOVERED'>;

const STATUS_OPTIONS: Array<[OpenStatus, string]> = [
  ['CHECKING', '문제가 어디까지 영향을 주는지 확인 중'],
  ['RESPONDING', '확인한 문제의 해결을 진행 중'],
];

function StatusForm({ incident, onClose }: Omit<IncidentDialogProps, 'open'>) {
  const [status, setStatus] = useState<OpenStatus>(incident.status === 'CHECKING' ? 'CHECKING' : 'RESPONDING');
  const [note, setNote] = useState('');
  const save = useAdminMutation(
    () => changeIncidentStatus(incident.incidentId, { status, ...(note.trim() && { note: note.trim() }) }),
    () => {
      notify('대응 상황을 저장했어요.');
      onClose();
    },
  );
  return (
    <>
      <p className={styles.hint}>진행 기록만 변경합니다. 서버를 켜거나 끄는 동작이 아닙니다.</p>
      <fieldset className={styles.options}>
        <legend className={styles.hint}>대응 상황</legend>
        {STATUS_OPTIONS.map(([value, description]) => (
          <label className={styles.option} key={value}>
            <input type="radio" name="status" checked={status === value} onChange={() => setStatus(value)} />
            <span>
              <strong>{INCIDENT[value].label}</strong>
              <span className={styles.hint}>{` ${description}`}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p className={styles.hint}>복구 확인은 ‘복구 확인 후 종료’에서 확인 내용과 함께 기록합니다.</p>
      <TextArea
        label="변경 메모"
        placeholder="변경 이유를 남겨 주세요 (선택)"
        helper="입력하면 조치 메모에 함께 남습니다"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      {save.isError && (
        <p role="alert" className={styles.error}>
          {saveMessage(save.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button disabled={save.isPending} onClick={() => save.mutate(undefined)}>
          저장
        </Button>
      </div>
    </>
  );
}

export function StatusDialog({ open, incident, onClose }: IncidentDialogProps) {
  return (
    <Dialog open={open} title="대응 상황 수정" onClose={onClose}>
      <StatusForm incident={incident} onClose={onClose} />
    </Dialog>
  );
}

function RecoveryForm({ incident, onClose }: Omit<IncidentDialogProps, 'open'>) {
  const [recoveredAt, setRecoveredAt] = useState(() => toLocalInput(new Date().toISOString()));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ time?: string; note?: string }>({});
  const save = useAdminMutation(
    (input: { recoveredAt: string; note: string }) => recoverIncident(incident.incidentId, input),
    () => {
      notify('복구 확인 후 종료했어요.');
      onClose();
    },
  );
  const submit = () => {
    const time = fromLocalInput(recoveredAt);
    const text = note.trim();
    const timeError = !time ? '복구 확인 시각을 입력해 주세요.' : new Date(time) > new Date() ? '미래 시각은 입력할 수 없어요.' : undefined;
    setErrors({ time: timeError, note: text ? undefined : '확인 내용을 입력해 주세요.' });
    if (time && !timeError && text) save.mutate({ recoveredAt: time, note: text });
  };
  return (
    <>
      <p className={styles.hint}>문제가 있던 기능이 다시 동작하는 것을 확인한 뒤 종료합니다. 실제로 확인한 내용을 남겨 주세요.</p>
      <p>{`${incident.title} · 영향받는 기능 · ${incident.features.map((feature) => FEATURE_LABELS[feature]).join(', ')}`}</p>
      <TextField
        label="복구 확인 시각 *"
        type="datetime-local"
        helper="실제로 복구를 확인한 시각을 입력합니다 (KST)"
        error={errors.time}
        value={recoveredAt}
        onChange={(event) => setRecoveredAt(event.target.value)}
      />
      <TextArea
        label="확인 내용 *"
        helper="필수 · 조치 메모에 함께 남습니다"
        error={errors.note}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <p className={styles.hint}>종료한 장애는 수정할 수 없습니다. 켜 둔 공지가 있으면 종료 전에 ‘내용 수정’에서 꺼 주세요.</p>
      {save.isError && (
        <p role="alert" className={styles.error}>
          {saveMessage(save.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button disabled={save.isPending} onClick={submit}>
          종료
        </Button>
      </div>
    </>
  );
}

export function RecoveryDialog({ open, incident, onClose }: IncidentDialogProps) {
  return (
    <Dialog open={open} title="복구 확인 후 종료" onClose={onClose}>
      <RecoveryForm incident={incident} onClose={onClose} />
    </Dialog>
  );
}
