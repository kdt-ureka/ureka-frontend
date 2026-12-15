import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type Catalogs, type Persona, type PersonaList, type Preferences } from '@/app/api/contract';
import { visitorRequest } from '@/app/api/visitorRequest';

export const personasQuery = queryOptions({
  queryKey: ['personas'],
  queryFn: ({ signal }) => visitorRequest<PersonaList>(endpoints.personas, { signal }),
});

export const catalogsQuery = queryOptions({
  queryKey: ['catalogs'],
  queryFn: ({ signal }) => apiRequest<Catalogs>(endpoints.catalogs, { signal }),
  staleTime: 5 * 60_000,
});

export const preferencesQuery = queryOptions({
  queryKey: ['preferences'],
  queryFn: async ({ signal }) => (await apiRequest<{ preferences: Preferences }>(endpoints.preferences, { signal })).preferences,
});

export const updateOttProviders = (ottProviderIds: string[]) =>
  apiRequest<{ preferences: Preferences }>(endpoints.preferences, { method: 'PATCH', body: { ottProviderIds } });

export type PersonaPreferencesInput = Omit<Preferences, 'eraIds' | 'countryCodes'> & { countryCodes: string[] };

export const createPersona = async (preferences: PersonaPreferencesInput, idempotencyKey: string) =>
  (await apiRequest<{ persona: Persona }>(endpoints.personas, { method: 'POST', body: preferences, idempotencyKey })).persona;

export const updatePersona = async (personaId: string, body: { name?: string; preferences?: PersonaPreferencesInput }) =>
  (await apiRequest<{ persona: Persona }>(endpoints.persona(personaId), { method: 'PATCH', body })).persona;
