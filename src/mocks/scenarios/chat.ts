import type { Message, Persona, RecommendationResult } from '@/app/api/contract';
import { contents, seedUser } from '../data';
import { mockState, type MockChatScenario } from '../state';

/** AI 추천 채팅 페이지 스토리용 가짜 데이터. PageStory가 매번 초기화하는 mockState만 바꾼다 */

const OWNER = seedUser.userId;
const AT = '2026-11-04T21:00:00+09:00';
const SCENARIO_KEY = 'ureka.mock.scenario';

export const CUSTOM_CHAT_PATH = '/chat/custom-1';
export const SYSTEM_CHAT_PATH = '/chat/system-rekkang';

export const customPersona: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: '내 취향을 기억하는 AI 페르소나',
  preferences: { genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'], ottProviderIds: ['netflix'], eraIds: ['era-2020'] },
};

/** 실패 흐름은 가짜 API가 localStorage 값을 읽어 고른다. 스토리끼리 새지 않게 쓰고 나면 지운다 */
export function setChatScenario(scenario: MockChatScenario | null) {
  try {
    if (scenario) localStorage.setItem(SCENARIO_KEY, scenario);
    else localStorage.removeItem(SCENARIO_KEY);
  } catch {
    // 저장소가 막혀 있으면 기본(성공) 응답만 볼 수 있다
  }
}

function recommendationOf(count: number): RecommendationResult {
  return {
    recommendationId: `story-recommendation-${count}`,
    personaId: customPersona.personaId,
    shortage: count < 3,
    aiGenerated: true,
    createdAt: AT,
    items: contents.slice(0, count).map(({ externalRating, watchProviders, ...content }) => ({
      content,
      reason: '한 회가 식사 시간에 딱 맞아요',
      watchProviders,
      externalRating,
    })),
  };
}

const message = (
  messageId: string,
  role: Message['role'],
  text: string,
  recommendation: RecommendationResult | null = null,
  status: Message['status'] = 'COMPLETED',
): Message => ({ messageId, role, text, status, recommendation, createdAt: AT });

function conversation(messages: Message[]) {
  mockState.conversations.push({
    conversationId: 'story-conversation',
    personaId: customPersona.personaId,
    personaType: 'CUSTOM',
    lastMessageAt: AT,
    updatedAt: AT,
    owner: OWNER,
    messages,
  });
}

const QUESTION = '밥 먹으면서 이미 본 영화 제외 30분 이내';

/** 회원 · 커스텀 페르소나, 대화 없음 (첫 화면) */
export function withCustomPersona() {
  setChatScenario(null);
  mockState.customPersonas[OWNER] = structuredClone(customPersona);
}

/** REC-004 기본: 질문을 보냈고 답변을 만드는 중 */
export function withThinking() {
  withCustomPersona();
  conversation([message('m1', 'USER', QUESTION), message('m2', 'ASSISTANT', '', null, 'PROCESSING')]);
}

/** REC-005 기본: 추천 3편. count로 1편·2편(결과 부족)도 만든다 */
export function withResult(count = 3) {
  withCustomPersona();
  const text =
    count === 3
      ? '밥 먹는 동안 가볍게 볼 수 있게, 30분 이내 작품 3개를 골라봤어요!'
      : `조건에 맞는 작품이 ${count}편뿐이에요. ‘30분 이내’ 조건을 조금 넓히면 더 찾을 수 있어요.`;
  conversation([message('m1', 'USER', QUESTION), message('m2', 'ASSISTANT', text, recommendationOf(count))]);
}

/** REC-004 실패-관계없는 요청: 추천과 관계없는 질문에 안내만 한 답변 */
export function withIrrelevantRequest() {
  withCustomPersona();
  conversation([
    message('m1', 'USER', '된장찌개 레시피 알려줘'),
    message('m2', 'ASSISTANT', '콘텐츠 추천을 찾아 드리는 일만 할 수 있어요. 어떤 기분이나 상황인지 알려주세요.'),
  ]);
}

/** REC-004 추가 시안 1: 조건에 맞는 작품이 없는 답변 */
export function withNoMatch() {
  withCustomPersona();
  conversation([
    message('m1', 'USER', '범죄 / 스릴러 영화 제안해줘'),
    message('m2', 'ASSISTANT', '조건에 맞는 작품을 찾지 못했어요. 이런 장르는 어떠세요?', recommendationOf(0)),
  ]);
}

/** 회원 · 오늘 질문을 n번 쓴 상태 (한도 30) */
export function withMemberQuotaUsed(used: number) {
  withCustomPersona();
  mockState.quotaUsed[OWNER] = used;
}

/** 비회원 · 시스템 페르소나 주소로 직접 들어와 오늘 질문을 n번 쓴 상태 (한도 3) */
export function withGuestQuotaUsed(used: number) {
  setChatScenario(null);
  mockState.quotaUsed.guest = used;
}
