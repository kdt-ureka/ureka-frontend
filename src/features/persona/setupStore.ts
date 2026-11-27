import { createStore } from 'zustand/vanilla';
import { createIdempotencyKey } from '@/app/api/chat';
import type { Persona, Preferences } from '@/app/api/contract';

interface SetupState extends Preferences {
  /** '이용중인 OTT가 없어요'를 명시적으로 선택했는지 표시하는 화면 상태 */
  noOttSelected: boolean;
  /** 1단계를 끝냈다. 새로고침으로 OTT 선택이 사라졌는지 구분해 조용히 빈 값으로 저장되는 일을 막는다 */
  ottConfirmed: boolean;
  /** 생성 한 건당 하나. 같은 내용의 재시도에만 다시 써서 중복 생성을 막는다 */
  idempotencyKey: string;
  /** 이 키로 마지막에 보낸 내용 */
  submitted: string | null;
  /** 다시 설정하기로 들어왔으면 고칠 커스텀 페르소나 ID. 마지막 단계에서 새로 만들지 않고 이 페르소나를 고친다 */
  editingPersonaId: string | null;
  /** 처음 만든 직후 완료 화면에서 ‘이전’으로 돌아온 경우. 다시 완료하면 신규 사용자처럼 홈으로 간다 */
  firstSetup: boolean;
}

const initial = (): SetupState => ({
  genreIds: [],
  ottProviderIds: [],
  noOttSelected: false,
  eraIds: [],
  ottConfirmed: false,
  idempotencyKey: createIdempotencyKey(),
  submitted: null,
  editingPersonaId: null,
  firstSetup: false,
});

/** 3단계 화면을 오가는 동안 선택을 유지한다. 새로고침하면 1단계부터 다시 고른다 */
export const setupStore = createStore<SetupState>(initial);

export function resetSetup() {
  setupStore.setState(initial());
}

/** #92 다시 설정하기: 저장된 취향을 고른 상태로 1단계부터 다시 밟는다(Figma 2527:43895) */
export function startEditing(persona: Persona, { firstSetup = false }: { firstSetup?: boolean } = {}) {
  const preferences = persona.preferences ?? { genreIds: [], ottProviderIds: [], eraIds: [] };
  setupStore.setState({
    ...initial(),
    genreIds: preferences.genreIds,
    ottProviderIds: preferences.ottProviderIds,
    // OTT 없이 만든 페르소나는 ‘이용중인 OTT가 없어요’를 고른 상태로 보여 준다(#93 리뷰)
    noOttSelected: preferences.ottProviderIds.length === 0,
    eraIds: preferences.eraIds,
    ottConfirmed: true,
    editingPersonaId: persona.personaId,
    firstSetup,
  });
}

/** 같은 키에 다른 본문을 보내면 서버가 409로 거절하므로 내용이 바뀌면 키도 바꾼다 */
export function idempotencyKeyFor(preferences: Preferences) {
  const body = JSON.stringify(preferences);
  const { idempotencyKey, submitted } = setupStore.getState();
  const key = submitted === null || submitted === body ? idempotencyKey : createIdempotencyKey();
  setupStore.setState({ idempotencyKey: key, submitted: body });
  return key;
}

export function toggleId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}
