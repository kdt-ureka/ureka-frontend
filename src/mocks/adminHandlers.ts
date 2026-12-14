import { http, type HttpHandler } from 'msw';
import { endpoints, type Page } from '@/app/api/contract';
import {
  adminEndpoints,
  type AlertDetail,
  type AlertSummary,
  type IncidentDetail,
  type IncidentInput,
  type IncidentStatus,
  type IncidentSummary,
} from '@/features/admin/contract';
import { apiUrl, fail, ok } from './handlers';

// 관리자 콘솔 시연용 가짜 데이터. 실제 장애 기록이 아니다.
const at = (date: string, time: string) => `2026-10-${date}T${time}:00+09:00`;

const alert = (over: Partial<AlertDetail> & Pick<AlertDetail, 'alertId' | 'feature'>): AlertDetail => ({
  fingerprint: `fp-${over.alertId}`,
  detectionStatus: 'FIRING',
  reviewStatus: 'UNREVIEWED',
  reason: null,
  incidentId: null,
  firedAt: at('26', '14:20'),
  resolvedAt: null,
  ...over,
});

const seedAlerts = (): AlertDetail[] => [
  alert({ alertId: 'alert-1', feature: 'CUSTOM_REC_CHAT' }),
  alert({ alertId: 'alert-2', feature: 'SYSTEM_REC', firedAt: at('26', '14:12') }),
  alert({
    alertId: 'alert-3',
    feature: 'SEARCH',
    detectionStatus: 'UNKNOWN',
    reviewStatus: 'REVIEWED',
    firedAt: at('26', '13:58'),
    reason: '수집 복구 대기',
  }),
  alert({
    alertId: 'alert-4',
    feature: 'CUSTOM_PERSONA_CREATE',
    detectionStatus: 'RESOLVED',
    reviewStatus: 'REVIEWED',
    firedAt: at('26', '11:03'),
    resolvedAt: at('26', '11:30'),
    reason: '장애 등록 후 복구 확인',
    incidentId: 'incident-3',
  }),
  alert({
    alertId: 'alert-5',
    feature: 'CHAT_HISTORY',
    detectionStatus: 'RESOLVED',
    reviewStatus: 'REVIEWED',
    firedAt: at('25', '22:40'),
    resolvedAt: at('25', '23:05'),
    reason: '일시적 지연으로 확인',
    incidentId: 'incident-1',
  }),
];

const seedIncidents = (): IncidentDetail[] => [
  {
    incidentId: 'incident-1',
    title: '추천 일부 요청 실패',
    features: ['CUSTOM_REC_CHAT'],
    status: 'RESPONDING',
    impact: '일부 커스텀 추천 요청에서 결과를 받지 못함. 검색은 이용 가능',
    occurredAt: at('26', '14:30'),
    expectedRecoveryAt: null,
    recoveredAt: null,
    userNotice: { message: '현재 일부 추천 요청이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.', active: true },
    notes: [{ noteId: 'note-1', text: '관련 담당과 원인 확인 시작', createdAt: at('26', '14:35') }],
  },
  {
    incidentId: 'incident-2',
    title: '검색 결과 일부 지연',
    features: ['SEARCH'],
    status: 'CHECKING',
    impact: '일부 검색 결과가 늦게 표시됨',
    occurredAt: at('26', '14:02'),
    expectedRecoveryAt: null,
    recoveredAt: null,
    userNotice: null,
    notes: [],
  },
  {
    incidentId: 'incident-3',
    title: '페르소나 생성 실패',
    features: ['CUSTOM_PERSONA_CREATE'],
    status: 'RECOVERED',
    impact: '커스텀 페르소나 생성 요청이 일부 실패함',
    occurredAt: at('26', '10:45'),
    expectedRecoveryAt: null,
    recoveredAt: at('26', '11:40'),
    userNotice: null,
    notes: [{ noteId: 'note-2', text: '생성 요청이 정상 응답하는 것을 확인', createdAt: at('26', '11:40') }],
  },
];

const fresh = () => ({ alerts: seedAlerts(), incidents: seedIncidents(), sequence: 0 });
let state = fresh();

export function resetAdminMock() {
  state = fresh();
}

const now = () => new Date().toISOString();

const denied = (request: Request) =>
  request.headers.get('Authorization')?.includes('mock-access-token') ? null : fail(401, 'AUTH_UNAUTHORIZED');

const summaryOf = ({ alertId, feature, detectionStatus, reviewStatus, incidentId, firedAt, resolvedAt }: AlertDetail): AlertSummary => ({
  alertId,
  feature,
  detectionStatus,
  reviewStatus,
  incidentId,
  firedAt,
  resolvedAt,
});

const incidentSummary = ({ incidentId, title, status, occurredAt, recoveredAt }: IncidentDetail): IncidentSummary => ({
  incidentId,
  title,
  status,
  occurredAt,
  recoveredAt,
});

function record(incident: IncidentDetail, text: string) {
  state.sequence += 1;
  const note = { noteId: `note-new-${state.sequence}`, text, createdAt: now() };
  incident.notes.push(note);
  return note;
}

const findIncident = (id: unknown) => state.incidents.find((item) => item.incidentId === id);
const findAlert = (id: unknown) => state.alerts.find((item) => item.alertId === id);
const url = (path: string) => apiUrl(path);
/** 엔드포인트 함수는 값을 인코딩하므로 MSW 경로 변수는 뒤에 넣는다 */
const withId = (endpoint: (id: string) => string) => endpoint('ID').replace('ID', ':id');
const notFound = () => fail(404, 'COMMON_NOT_FOUND');
const closed = () => fail(409, 'ADMIN_INCIDENT_CLOSED');

export const adminHandlers: HttpHandler[] = [
  http.get(
    url('/api/auth/v1/admin/me'),
    ({ request }) =>
      denied(request) ??
      ok({
        admin: { accountId: 'mock-admin', username: 'mockadmin', name: '운영자', role: 'SUPER_ADMIN' },
        passwordChangeRequired: false,
      }),
  ),
  http.get(url(endpoints.publicNotice), () => {
    const message = state.incidents.find((incident) => incident.userNotice?.active)?.userNotice?.message;
    return ok({ notice: message ? { message, updatedAt: at('26', '14:36') } : null });
  }),
  http.get(url(adminEndpoints.alerts), ({ request }) => {
    const page: Page<AlertSummary> = { items: state.alerts.map(summaryOf), nextCursor: null };
    return denied(request) ?? ok(page);
  }),
  http.get(url(withId(adminEndpoints.alert)), ({ request, params }) => {
    const item = findAlert(params.id);
    return denied(request) ?? (item ? ok({ alert: item }) : notFound());
  }),
  http.patch(url(withId(adminEndpoints.alertReview)), async ({ request, params }) => {
    const blocked = denied(request);
    if (blocked) return blocked;
    const item = findAlert(params.id);
    if (!item) return notFound();
    const { status, reason } = (await request.json()) as { status: 'IN_REVIEW' | 'REVIEWED'; reason?: string };
    if (item.reviewStatus === 'REVIEWED') return fail(409, 'ADMIN_ALERT_REVIEW_INVALID');
    item.reviewStatus = status;
    item.reason = reason ?? null;
    return ok({ alert: { alertId: item.alertId, reviewStatus: item.reviewStatus, reason: item.reason, incidentId: item.incidentId } });
  }),
  http.put(url(withId(adminEndpoints.alertIncident)), async ({ request, params }) => {
    const blocked = denied(request);
    if (blocked) return blocked;
    const item = findAlert(params.id);
    const { incidentId } = (await request.json()) as { incidentId: string };
    const incident = findIncident(incidentId);
    if (!item || !incident) return notFound();
    if (incident.status === 'RECOVERED') return closed();
    if (item.incidentId && item.incidentId !== incidentId) return fail(409, 'ADMIN_ALERT_ALREADY_LINKED');
    item.incidentId = incidentId;
    return ok({ alert: { alertId: item.alertId, incidentId } });
  }),
  http.get(
    url(adminEndpoints.incidents),
    ({ request }) => denied(request) ?? ok({ items: state.incidents.map(incidentSummary), nextCursor: null }),
  ),
  http.post(url(adminEndpoints.incidents), async ({ request }) => {
    const blocked = denied(request);
    if (blocked) return blocked;
    if (!request.headers.get('Idempotency-Key')) return fail(400, 'COMMON_INVALID_INPUT');
    const { alertIds = [], userNotice = null, ...input } = (await request.json()) as IncidentInput;
    state.sequence += 1;
    const incident: IncidentDetail = {
      ...input,
      incidentId: `incident-new-${state.sequence}`,
      status: 'CHECKING',
      recoveredAt: null,
      userNotice,
      notes: [],
    };
    state.incidents.unshift(incident);
    for (const alertId of alertIds) {
      const item = findAlert(alertId);
      if (item) item.incidentId = incident.incidentId;
    }
    return ok({ incident }, 201);
  }),
  http.get(url(withId(adminEndpoints.incident)), ({ request, params }) => {
    const incident = findIncident(params.id);
    return (
      denied(request) ??
      (incident
        ? ok({ incident: { ...incident, alerts: state.alerts.filter((alert) => alert.incidentId === incident.incidentId).map(summaryOf) } })
        : notFound())
    );
  }),
  http.patch(url(withId(adminEndpoints.incident)), async ({ request, params }) => {
    const blocked = denied(request);
    if (blocked) return blocked;
    const incident = findIncident(params.id);
    if (!incident) return notFound();
    if (incident.status === 'RECOVERED') return closed();
    Object.assign(incident, await request.json());
    return ok({ incident });
  }),
  http.patch(url(withId(adminEndpoints.incidentStatus)), async ({ request, params }) => {
    const blocked = denied(request);
    if (blocked) return blocked;
    const incident = findIncident(params.id);
    if (!incident) return notFound();
    if (incident.status === 'RECOVERED') return closed();
    const { status, note } = (await request.json()) as { status: IncidentStatus; note?: string };
    incident.status = status;
    if (note) record(incident, note);
    return ok({ incident: { incidentId: incident.incidentId, status, notes: incident.notes } });
  }),
  http.post(url(withId(adminEndpoints.incidentRecovery)), async ({ request, params }) => {
    const blocked = denied(request);
    if (blocked) return blocked;
    const incident = findIncident(params.id);
    if (!incident) return notFound();
    if (incident.status === 'RECOVERED') return closed();
    const { recoveredAt, note } = (await request.json()) as { recoveredAt: string; note: string };
    incident.status = 'RECOVERED';
    incident.recoveredAt = recoveredAt;
    record(incident, note);
    return ok({ incident: { incidentId: incident.incidentId, status: incident.status, recoveredAt } });
  }),
  http.post(url(withId(adminEndpoints.incidentNotes)), async ({ request, params }) => {
    const blocked = denied(request);
    if (blocked) return blocked;
    const incident = findIncident(params.id);
    if (!incident) return notFound();
    const { text } = (await request.json()) as { text: string };
    return ok({ note: record(incident, text) }, 201);
  }),
];
