// 관리자 API 계약. 기준은 ureka_API명세서_v1.0의 API-OPS다. 실제 제공 범위는 ureka-ops의 구현 상태를 따른다.
const ADMIN = '/api/admin/v1';
const id = encodeURIComponent;

export const adminEndpoints = {
  alerts: `${ADMIN}/alerts`,
  alert: (alertId: string) => `${ADMIN}/alerts/${id(alertId)}`,
  alertReview: (alertId: string) => `${ADMIN}/alerts/${id(alertId)}/review`,
  alertIncident: (alertId: string) => `${ADMIN}/alerts/${id(alertId)}/incident`,
  incidents: `${ADMIN}/incidents`,
  incident: (incidentId: string) => `${ADMIN}/incidents/${id(incidentId)}`,
  incidentStatus: (incidentId: string) => `${ADMIN}/incidents/${id(incidentId)}/status`,
  incidentRecovery: (incidentId: string) => `${ADMIN}/incidents/${id(incidentId)}/recovery`,
  incidentNotes: (incidentId: string) => `${ADMIN}/incidents/${id(incidentId)}/notes`,
};

export type Feature = 'SYSTEM_REC' | 'CUSTOM_REC_CHAT' | 'CUSTOM_PERSONA_CREATE' | 'CHAT_HISTORY' | 'SEARCH' | 'SYSTEM_CHAT' | 'AUTH';
export type DetectionStatus = 'FIRING' | 'RESOLVED' | 'UNKNOWN';
export type ReviewStatus = 'UNREVIEWED' | 'IN_REVIEW' | 'REVIEWED';
export type IncidentStatus = 'CHECKING' | 'RESPONDING' | 'RECOVERED';

export interface AlertSummary {
  alertId: string;
  feature: Feature;
  detectionStatus: DetectionStatus;
  reviewStatus: ReviewStatus;
  incidentId: string | null;
  firedAt: string;
  resolvedAt: string | null;
  title?: string;
  lastUpdatedAt?: string;
}

export interface AlertDetail extends AlertSummary {
  fingerprint: string;
  reason: string | null;
  environment?: string;
  evidenceSummary?: string;
  reviewer?: string | null;
}

export interface IncidentSummary {
  incidentId: string;
  title: string;
  status: IncidentStatus;
  occurredAt: string | null;
  recoveredAt: string | null;
}

export interface UserNotice {
  message: string;
  /** true면 사용자 화면 상단에 공지 배너가 나온다 */
  active: boolean;
}

export interface IncidentNote {
  noteId: string;
  text: string;
  createdAt: string;
}

export interface IncidentDetail extends IncidentSummary {
  features: Feature[];
  impact: string;
  expectedRecoveryAt: string | null;
  userNotice: UserNotice | null;
  notes: IncidentNote[];
  alerts?: Omit<AlertSummary, 'incidentId'>[];
  timeline?: Array<{ entryId: string; type: string; author: string; text: string; createdAt: string }>;
  recoveryNote?: string | null;
}

export interface IncidentInput {
  title: string;
  features: Feature[];
  impact: string;
  occurredAt: string | null;
  expectedRecoveryAt: string | null;
  userNotice?: UserNotice;
  alertIds?: string[];
}
