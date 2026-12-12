import type { StatusBadgeProps } from '@/components/atoms/StatusBadge';
import { ApiError } from '@/app/api/ApiError';
import type { DetectionStatus, Feature, IncidentStatus, ReviewStatus } from './contract';

type Tone = StatusBadgeProps['tone'];
interface Label {
  label: string;
  tone: Tone;
}

export const FEATURE_LABELS: Record<Feature, string> = {
  CUSTOM_REC_CHAT: '커스텀 페르소나 추천·채팅',
  SYSTEM_REC: '시스템 페르소나 추천',
  CUSTOM_PERSONA_CREATE: '커스텀 페르소나 생성',
  CHAT_HISTORY: '대화 이력 조회',
  SEARCH: '기본 검색',
  AUTH: '로그인·회원가입',
  SYSTEM_CHAT: '시스템 페르소나 채팅',
};

/** 화면에서 고를 수 있는 기능. SYSTEM_CHAT은 기능을 채택할 때만 쓴다 */
export const SELECTABLE_FEATURES: Feature[] = ['CUSTOM_REC_CHAT', 'SYSTEM_REC', 'CUSTOM_PERSONA_CREATE', 'CHAT_HISTORY', 'SEARCH', 'AUTH'];

export const DETECTION: Record<DetectionStatus, Label> = {
  FIRING: { label: '발생 중', tone: 'danger' },
  UNKNOWN: { label: '확인 불가', tone: 'neutral' },
  RESOLVED: { label: '해제', tone: 'success' },
};

export const REVIEW: Record<ReviewStatus, Label> = {
  UNREVIEWED: { label: '미확인', tone: 'warning' },
  IN_REVIEW: { label: '확인 중', tone: 'info' },
  REVIEWED: { label: '확인 완료', tone: 'neutral' },
};

export const INCIDENT: Record<IncidentStatus, Label> = {
  CHECKING: { label: '확인 중', tone: 'warning' },
  RESPONDING: { label: '대응 중', tone: 'info' },
  RECOVERED: { label: '복구 확인', tone: 'success' },
};

const parts = (iso: string) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map(({ type, value }) => [type, value]),
  );

/** 관리자 화면의 시각은 모두 KST다 */
export function timeOf(iso: string | null) {
  if (!iso) return '미확인';
  const { hour, minute } = parts(iso);
  return `${hour}:${minute}`;
}

export function shortDate(iso: string | null) {
  if (!iso) return '미확인';
  const { month, day } = parts(iso);
  return `${month}.${day} ${timeOf(iso)}`;
}

export function longDate(iso: string | null) {
  if (!iso) return '미확인';
  const { month, day } = parts(iso);
  return `${Number(month)}월 ${Number(day)}일 ${timeOf(iso)}`;
}

/** datetime-local 입력값은 시간대가 없어 KST로 맞춘다 */
export function toLocalInput(iso: string | null) {
  if (!iso) return '';
  const { year, month, day } = parts(iso);
  return `${year}-${month}-${day}T${timeOf(iso)}`;
}

export const fromLocalInput = (value: string) => (value ? `${value}:00+09:00` : null);

const CODE_MESSAGES: Record<string, string> = {
  ADMIN_INCIDENT_CLOSED: '이미 종료된 장애예요. 화면을 새로고침해 확인해 주세요.',
  ADMIN_ALERT_ALREADY_LINKED: '이미 다른 장애에 연결된 알림이에요.',
  ADMIN_ALERT_REVIEW_INVALID: '이미 처리된 알림이에요. 화면을 새로고침해 확인해 주세요.',
};

export const saveMessage = (error: unknown) =>
  (error instanceof ApiError && CODE_MESSAGES[error.code]) || '저장하지 못했습니다. 저장 완료로 표시하지 않으며, 다시 시도할 수 있어요.';
