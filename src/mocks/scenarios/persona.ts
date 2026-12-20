import type { Persona } from '@/app/api/contract';
import { setupStore } from '@/features/persona/setupStore';
import { seedUser } from '@/mocks/data';
import { mockState } from '@/mocks/state';

// AI 페르소나 만들기 스토리용 상태. PageStory가 열 때마다 mockState와 setupStore를 비운 뒤 부른다

const customPersona: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: '내 취향을 기억하는 AI 페르소나',
  preferences: { genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'], ottProviderIds: ['netflix'], eraIds: ['era-2020'] },
};

/** 커스텀 페르소나를 이미 만든 회원 */
export const withCustomPersona = () => {
  mockState.customPersonas[seedUser.userId] = structuredClone(customPersona);
};

/** 1단계에서 OTT 두 개를 골랐다(Figma REC_SETUP-001 선택 후: 티빙·쿠팡플레이) */
export const ottPicked = () => {
  setupStore.setState({ ottProviderIds: ['tving', 'coupangplay'] });
};

/** 1단계를 마쳤다. 장르 단계는 이게 없으면 1단계로 돌려보낸다 */
export const ottDone = () => {
  setupStore.setState({ ottConfirmed: true });
};

/** 장르 네 개를 골랐다 */
export const genresPicked = () => {
  ottDone();
  setupStore.setState({ genreIds: ['genre-romance', 'genre-thriller', 'genre-comedy', 'genre-fantasy'] });
};

/** 2단계까지 마쳤다(장르 3개). 3단계(국가)는 1단계를 마친 표시가 없으면 1단계로 돌려보낸다 */
export const genresDone = () => {
  ottDone();
  setupStore.setState({ genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'] });
};

/** 국가 하나를 골랐다(Figma REC_SETUP-005 선택 후 2834:41640: 미국) */
export const eraPicked = () => {
  genresDone();
  setupStore.setState({ countryIds: ['country-us'] });
};
