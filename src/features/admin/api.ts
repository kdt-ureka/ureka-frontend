import { queryOptions, useMutation, useQueryClient, type MutationFunction } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import type { Page } from '@/app/api/contract';
import {
  adminEndpoints,
  type AlertDetail,
  type AlertSummary,
  type IncidentDetail,
  type IncidentInput,
  type IncidentStatus,
  type IncidentSummary,
} from './contract';

const LIST_LIMIT = 'limit=100';

export const alertsQuery = queryOptions({
  queryKey: ['admin', 'alerts'],
  queryFn: async ({ signal }) => (await apiRequest<Page<AlertSummary>>(`${adminEndpoints.alerts}?${LIST_LIMIT}`, { signal })).items,
});

export const alertQuery = (alertId: string) =>
  queryOptions({
    queryKey: ['admin', 'alerts', alertId],
    queryFn: async ({ signal }) => (await apiRequest<{ alert: AlertDetail }>(adminEndpoints.alert(alertId), { signal })).alert,
  });

export const incidentsQuery = queryOptions({
  queryKey: ['admin', 'incidents'],
  queryFn: async ({ signal }) => (await apiRequest<Page<IncidentSummary>>(`${adminEndpoints.incidents}?${LIST_LIMIT}`, { signal })).items,
});

export const incidentQuery = (incidentId: string) =>
  queryOptions({
    queryKey: ['admin', 'incidents', incidentId],
    queryFn: async ({ signal }) =>
      (await apiRequest<{ incident: IncidentDetail }>(adminEndpoints.incident(incidentId), { signal })).incident,
  });

export const reviewAlert = (alertId: string, body: { status: 'IN_REVIEW' } | { status: 'REVIEWED'; reason: string }) =>
  apiRequest(adminEndpoints.alertReview(alertId), { method: 'PATCH', body });

export const linkAlert = (alertId: string, incidentId: string) =>
  apiRequest(adminEndpoints.alertIncident(alertId), { method: 'PUT', body: { incidentId } });

export const createIncident = async (body: IncidentInput, idempotencyKey: string) =>
  (await apiRequest<{ incident: IncidentDetail }>(adminEndpoints.incidents, { method: 'POST', body, idempotencyKey })).incident;

export const updateIncident = (incidentId: string, body: Partial<IncidentInput>) =>
  apiRequest(adminEndpoints.incident(incidentId), { method: 'PATCH', body });

export const changeIncidentStatus = (incidentId: string, body: { status: Exclude<IncidentStatus, 'RECOVERED'>; note?: string }) =>
  apiRequest(adminEndpoints.incidentStatus(incidentId), { method: 'PATCH', body });

export const recoverIncident = (incidentId: string, body: { recoveredAt: string; note: string }) =>
  apiRequest(adminEndpoints.incidentRecovery(incidentId), { method: 'POST', body });

export const addIncidentNote = (incidentId: string, text: string) =>
  apiRequest(adminEndpoints.incidentNotes(incidentId), { method: 'POST', body: { text } });

/** 알림과 장애는 서로 연결돼 있어 저장하면 관리자 데이터를 함께 다시 읽는다 */
export function useAdminMutation<TInput, TResult = unknown>(
  mutationFn: MutationFunction<TResult, TInput>,
  onDone?: (result: TResult) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin'] }),
        queryClient.invalidateQueries({ queryKey: ['public-notice'] }),
      ]);
      onDone?.(result);
    },
  });
}
