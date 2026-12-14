import type { Catalogs, ChatConditions } from '@/app/api/contract';

export const RUNTIME_PRESETS = [
  { label: '30분 이내', conditions: { maxRuntimeMinutes: 30 } },
  { label: '1시간 이상', conditions: { minRuntimeMinutes: 60 } },
];

export const EXCLUDE_WATCHED_LABEL = '이미 본 영화 제외';

/** Figma REC-001(4778:18997) 재추천 칩. ‘이미 본 거예요’도 다른 칩처럼 그 문장을 질문으로 보낸다(PD 확인, #102) */
export const RERECOMMEND_PRESETS = ['다른 3개 보기', '더 짧은 걸로', '더 웃긴 걸로', '같이 볼 거로 바꾸기', '이미 본 거예요'];

/**
 * 상태(기분) 칩 표시 이름. PD 리뷰(#126, 12/13 · Figma REC-002 2834:41697 · REC-003 3857:52464)대로 보여 준다.
 * content 선택지(API-CONTENT-001 moods)의 이름은 아직 요구사항 v1.0 그대로라 화면에서만 바꾼다.
 * 서버로는 이름이 아니라 moodIds를 보낸다. content 쪽 이름이 시안대로 바뀌면 이 표는 쓰이지 않으니 지우면 된다
 */
const MOOD_DISPLAY_LABELS: Partial<Record<string, string>> = {
  '기쁠 때': '웃고 싶을 때 볼',
  '우울할 때': '우울할 때 볼',
  '슬플 때': '울고 싶을 때 볼',
};

/** 채팅 화면에서 쓰는 선택지: 상태 이름만 시안 표시 이름으로 바꾼다(ID는 그대로) */
export function withChatMoodLabels(catalogs: Catalogs | undefined): Catalogs | undefined {
  if (!catalogs) return catalogs;
  return { ...catalogs, moods: catalogs.moods.map((mood) => ({ ...mood, label: MOOD_DISPLAY_LABELS[mood.label] ?? mood.label })) };
}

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
  const moodIds = pickIds(text, catalogs?.moods ?? []);
  const conditions: ChatConditions = {
    ...(situationIds.length > 0 && { situationIds }),
    ...(moodIds.length > 0 && { moodIds }),
    ...Object.assign({}, ...RUNTIME_PRESETS.filter(({ label }) => hasPhrase(text, label)).map((preset) => preset.conditions)),
    ...(hasPhrase(text, EXCLUDE_WATCHED_LABEL) && { excludeWatched: true }),
  };
  return Object.keys(conditions).length > 0 ? conditions : undefined;
}
