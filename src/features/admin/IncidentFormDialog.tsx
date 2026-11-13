import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { TextArea } from '@/components/molecules/TextArea';
import { TextField } from '@/components/molecules/TextField';
import { Dialog } from '@/components/organisms/Dialog';
import { createIncident, updateIncident, useAdminMutation } from './api';
import type { AlertDetail, Feature, IncidentDetail, IncidentInput } from './contract';
import { FEATURE_LABELS, fromLocalInput, saveMessage, SELECTABLE_FEATURES, toLocalInput } from './labels';
import styles from './admin.module.css';

const incidentSchema = z
  .object({
    title: z.string().trim().min(1, '제목을 입력해 주세요.'),
    features: z.array(z.string()).min(1, '영향받는 기능을 하나 이상 골라 주세요.'),
    impact: z.string().trim().min(1, '확인된 영향을 입력해 주세요.'),
    occurredAt: z.string().min(1, '발생 시각을 입력해 주세요.'),
    expectedRecoveryAt: z.string(),
    noticeActive: z.boolean(),
    noticeMessage: z.string().trim(),
  })
  .refine((value) => !value.noticeActive || value.noticeMessage.length > 0, {
    path: ['noticeMessage'],
    message: '안내 문구를 입력해 주세요.',
  });

type IncidentValues = z.input<typeof incidentSchema>;

export interface IncidentFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** 알림에서 들어오면 제목과 기능을 참고값으로 채우고 저장할 때 연결한다 */
  alert?: AlertDetail;
  /** 있으면 수정, 없으면 등록이다 */
  incident?: IncidentDetail;
}

function defaults(alert?: AlertDetail, incident?: IncidentDetail): IncidentValues {
  return {
    title: incident?.title ?? (alert ? `${FEATURE_LABELS[alert.feature]} 장애` : ''),
    features: incident?.features ?? (alert ? [alert.feature] : []),
    impact: incident?.impact ?? '',
    occurredAt: toLocalInput(incident?.occurredAt ?? null),
    expectedRecoveryAt: toLocalInput(incident?.expectedRecoveryAt ?? null),
    noticeActive: incident?.userNotice?.active ?? false,
    noticeMessage: incident?.userNotice?.message ?? '',
  };
}

function IncidentForm({ onClose, alert, incident }: Omit<IncidentFormDialogProps, 'open'>) {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<IncidentValues, unknown, z.output<typeof incidentSchema>>({
    resolver: zodResolver(incidentSchema),
    defaultValues: defaults(alert, incident),
  });
  const features = watch('features');
  // TextArea는 글자 수를 세려고 ref를 직접 써서 register의 ref를 받지 못한다
  const textArea = (name: 'impact' | 'noticeMessage') => ({
    value: watch(name),
    onChange: (event: ChangeEvent<HTMLTextAreaElement>) => setValue(name, event.target.value, { shouldDirty: true }),
  });
  const noticeActive = watch('noticeActive');

  // 응답을 잃고 같은 내용을 다시 저장해도 장애를 중복 생성하지 않는다.
  const createAttempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const save = useAdminMutation(
    async (input: IncidentInput) => {
      if (incident) {
        await updateIncident(incident.incidentId, input);
        return incident.incidentId;
      }
      const fingerprint = JSON.stringify(input);
      if (createAttempt.current?.fingerprint !== fingerprint) {
        createAttempt.current = { fingerprint, key: crypto.randomUUID() };
      }
      return (await createIncident(input, createAttempt.current.key)).incidentId;
    },
    (incidentId) => {
      notify(incident ? '장애 내용을 저장했어요.' : '장애를 등록했어요.');
      onClose();
      if (!incident) void navigate(`/admin/incidents/${encodeURIComponent(incidentId)}`);
    },
  );

  const submit = handleSubmit((values) => {
    save.mutate({
      title: values.title,
      features: values.features as Feature[],
      impact: values.impact,
      occurredAt: fromLocalInput(values.occurredAt) as string,
      expectedRecoveryAt: fromLocalInput(values.expectedRecoveryAt),
      ...((values.noticeMessage || incident?.userNotice) && {
        userNotice: { message: values.noticeMessage, active: values.noticeActive },
      }),
      ...(alert && { alertIds: [alert.alertId] }),
    });
  });

  const toggle = (feature: Feature) =>
    setValue('features', features.includes(feature) ? features.filter((item) => item !== feature) : [...features, feature], {
      shouldValidate: true,
    });

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {alert && (
        <p
          className={styles.hint}
        >{`감지 알림 ‘${FEATURE_LABELS[alert.feature]}’의 기능을 참고값으로 가져왔어요. 실제 영향을 확인한 뒤 저장하세요.`}</p>
      )}
      {incident && <p className={styles.hint}>대응 상황은 ‘대응 상황 수정’에서 바꿉니다.</p>}
      <TextField label="제목 *" helper="필수" error={errors.title?.message} {...register('title')} />
      <div role="group" aria-label="영향받는 기능" className={styles.formGroup}>
        <span className={styles.groupLabel}>영향받는 기능 *</span>
        <div className={styles.filters}>
          {SELECTABLE_FEATURES.map((feature) => (
            <Chip key={feature} size="s" state={features.includes(feature) ? 'selected' : 'default'} onClick={() => toggle(feature)}>
              {FEATURE_LABELS[feature]}
            </Chip>
          ))}
        </div>
        {errors.features?.message ? (
          <p className={styles.error}>{errors.features.message}</p>
        ) : (
          <p className={styles.hint}>여러 기능을 선택할 수 있어요. 영향이 확인되지 않은 기능은 전체 장애에 자동으로 포함하지 않습니다.</p>
        )}
      </div>
      <TextArea label="확인된 영향 *" helper="필수 · 확인한 영향만 적어 주세요" error={errors.impact?.message} {...textArea('impact')} />
      <div className={styles.formRow}>
        <TextField
          label="발생 시각 *"
          type="datetime-local"
          helper="필수 (KST)"
          error={errors.occurredAt?.message}
          {...register('occurredAt')}
        />
        <TextField label="복구 예상 시각" type="datetime-local" helper="확인된 경우만 입력합니다" {...register('expectedRecoveryAt')} />
      </div>
      <div role="group" aria-label="사용자 공지 배너" className={styles.formGroup}>
        <span className={styles.groupLabel}>사용자 공지 배너</span>
        <div className={styles.filters}>
          {[true, false].map((active) => (
            <Chip
              key={String(active)}
              size="s"
              state={noticeActive === active ? 'selected' : 'default'}
              onClick={() => setValue('noticeActive', active, { shouldValidate: true })}
            >
              {active ? '켜기' : '끄기'}
            </Chip>
          ))}
        </div>
      </div>
      <TextArea
        label="안내 문구"
        helper="내부 오류 원문·인증 정보·대화 원문은 넣지 않습니다"
        error={errors.noticeMessage?.message}
        {...textArea('noticeMessage')}
      />
      {!incident && <p className={styles.hint}>최초 등록은 ‘확인 중’으로 시작합니다.</p>}
      {save.isError && (
        <p role="alert" className={styles.error}>
          {saveMessage(save.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {incident ? '저장' : '등록'}
        </Button>
      </div>
    </form>
  );
}

export function IncidentFormDialog({ open, onClose, alert, incident }: IncidentFormDialogProps) {
  return (
    <Dialog open={open} title={incident ? '장애 내용 수정' : '장애 등록'} onClose={onClose}>
      <IncidentForm onClose={onClose} alert={alert} incident={incident} />
    </Dialog>
  );
}
