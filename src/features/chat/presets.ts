import type { Catalogs, ChatConditions } from '@/app/api/contract';

/** 러닝타임 칩. PD 리뷰(#126, 12/14 · Figma REC-003 3857:52464)대로 네 개다 */
export const RUNTIME_PRESETS = [
  { label: '30분 이내', conditions: { maxRuntimeMinutes: 30 } },
  { label: '1시간 이내', conditions: { maxRuntimeMinutes: 60 } },
  { label: '2시간 이내', conditions: { maxRuntimeMinutes: 120 } },
  { label: '2시간 이상', conditions: { minRuntimeMinutes: 120 } },
];

export const EXCLUDE_WATCHED_LABEL = '이미 본 영화 제외';

/** Figma REC-001(4778:18997) 재추천 칩. ‘이미 본 거예요’도 다른 칩처럼 그 문장을 질문으로 보낸다(PD 확인, #102) */
export const RERECOMMEND_PRESETS = ['다른 3개 보기', '더 짧은 걸로', '더 웃긴 걸로', '같이 볼 거로 바꾸기', '이미 본 거예요'];

/** 상황 칩. PD 리뷰(#126, 12/14 · Figma REC-003 3857:52464)대로 세 개만 보인다. ID는 content 선택지에서 같은 이름으로 찾는다 */
export const SITUATION_PRESETS = ['밥 먹으면서', '자기 전에', '같이 볼 거'];

/**
 * 상태 칩. PD 리뷰(#126, 12/14 · Figma REC-003 3857:52464)대로 보인다.
 * content 선택지(API-CONTENT-001 moods)에 뜻이 맞는 항목이 있는 칩만 그 moodIds를 함께 보내고,
 * 맞는 항목이 없는 칩(가볍게 보고 싶어 · 몰입이 필요해)은 입력 문장으로만 전달된다.
 * catalogLabels는 content의 이전 이름과 바뀐 이름(#195)을 모두 받는다
 */
export const MOOD_PRESETS: ReadonlyArray<{ label: string; catalogLabels: readonly string[] }> = [
  { label: '가볍게 보고 싶어', catalogLabels: [] },
  { label: '몰입이 필요해', catalogLabels: [] },
  { label: '웃고 싶어', catalogLabels: ['기쁠 때', '웃고 싶을 때 볼'] },
  { label: '위로받고 싶어', catalogLabels: ['위로가 필요한'] },
];

export const hasPhrase = (text: string, phrase: string) => text.includes(phrase);

export function addPhrase(text: string, phrase: string) {
  const base = text.trimEnd();
  return base ? `${base} ${phrase}` : phrase;
}

export function removePhrase(text: string, phrase: string) {
  return text.replace(phrase, '').replace(/ {2,}/g, ' ').trim();
}

/** 러닝타임은 하나만 고른다. 둘을 함께 고르면 최소가 최대보다 커져 서버가 거절한다 */
export function togglePhrase(text: string, phrase: string) {
  if (hasPhrase(text, phrase)) return removePhrase(text, phrase);
  const isRuntime = RUNTIME_PRESETS.some(({ label }) => label === phrase);
  const base = isRuntime ? RUNTIME_PRESETS.reduce((value, { label }) => removePhrase(value, label), text) : text;
  return addPhrase(base, phrase);
}

const pickIds = (text: string, items: Catalogs['situations']) => items.filter((item) => hasPhrase(text, item.label)).map((item) => item.id);

/** 칩의 선택 상태와 전송 값이 어긋나지 않도록 입력창의 문구에서 조건을 다시 만든다 */
export function deriveConditions(text: string, catalogs: Catalogs | undefined): ChatConditions | undefined {
  const situationIds = pickIds(text, catalogs?.situations ?? []);
  const moods = catalogs?.moods ?? [];
  const presetLabels = MOOD_PRESETS.filter(({ label }) => hasPhrase(text, label)).flatMap(({ catalogLabels }) => catalogLabels);
  const presetIds = moods.filter((mood) => presetLabels.includes(mood.label)).map((mood) => mood.id);
  const moodIds = [...new Set([...pickIds(text, moods), ...presetIds])];
  const conditions: ChatConditions = {
    ...(situationIds.length > 0 && { situationIds }),
    ...(moodIds.length > 0 && { moodIds }),
    ...Object.assign({}, ...RUNTIME_PRESETS.filter(({ label }) => hasPhrase(text, label)).map((preset) => preset.conditions)),
    ...(hasPhrase(text, EXCLUDE_WATCHED_LABEL) && { excludeWatched: true }),
  };
  return Object.keys(conditions).length > 0 ? conditions : undefined;
}
