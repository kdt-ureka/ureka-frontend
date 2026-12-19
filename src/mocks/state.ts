import type { Conversation, Message, MyRating, Persona, RecentSearch, User } from '@/app/api/contract';
import { resetMockEmailVerifications } from './emailVerifications';
import { seedUser } from './data';

const STATE_KEY = 'ureka.mock.state';
const SCENARIO_KEY = 'ureka.mock.scenario';
const DELAY_KEY = 'ureka.mock.chatDelayMs';

export type MockChatScenario = 'success' | 'ai-timeout' | 'limit' | 'drop-after-delta' | 'drop-before-accepted';

interface MockConversation extends Conversation {
  personaType: Persona['type'];
  title?: string;
  updatedAt: string;
  owner: string;
  messages: Message[];
}

interface MockChatRecord {
  chatRequestId: string;
  conversationId: string;
  userMessageId: string;
  assistantMessage: Message | null;
  key: string;
  requestBody?: string;
  owner: string;
}

export interface MockState {
  users: Array<User & { password: string }>;
  /** refresh 쿠키가 살아 있는 사용자. HttpOnly 쿠키를 흉내 낸 값이다 */
  currentUserId: string | null;
  /** 소셜 로그인 콜백이 심는 가입 쿠키를 흉내 낸 값. 가입을 끝내면 사라진다 */
  socialSignup: { email: string | null } | null;
  customPersonas: Record<string, Persona>;
  conversations: MockConversation[];
  chatRecords: MockChatRecord[];
  quotaUsed: Record<string, number>;
  genreQuotaUsed: Record<string, number>;
  ottPreferences: Record<string, string[]>;
  ignored: Record<string, string[]>;
  lastShown: Record<string, string[]>;
  watched: Array<{ contentId: string; ottProviderId: string; owner: string }>;
  recommendationRuns: Record<string, { owner: string; contentIds: string[] }>;
  ratingClicks: Record<string, Record<string, string>>;
  ratings: Record<string, Record<string, MyRating>>;
  recentSearches: Record<string, RecentSearch[]>;
  sequence: number;
}

function initialState(): MockState {
  return {
    users: [{ ...seedUser }],
    currentUserId: null,
    socialSignup: null,
    customPersonas: {},
    conversations: [],
    chatRecords: [],
    quotaUsed: {},
    genreQuotaUsed: {},
    ottPreferences: {},
    ignored: {},
    lastShown: {},
    watched: [],
    recommendationRuns: {},
    ratingClicks: {},
    ratings: {},
    recentSearches: {},
    sequence: 0,
  };
}

function load(): MockState {
  try {
    const saved = localStorage.getItem(STATE_KEY);
    if (saved) return { ...initialState(), ...(JSON.parse(saved) as Partial<MockState>) };
  } catch {
    // 저장소가 막혀 있으면 메모리 값으로 시작한다
  }
  return initialState();
}

export const mockState: MockState = load();

/** 새로고침해도 가입 정보와 대화가 남도록 저장한다 */
export function saveMockState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(mockState));
  } catch {
    // 메모리 값만으로 동작한다
  }
}

export function resetMockState() {
  resetMockEmailVerifications();
  Object.assign(mockState, initialState());
  saveMockState();
}

export function nextMockId(prefix: string) {
  mockState.sequence += 1;
  return `${prefix}-${mockState.sequence}`;
}

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** 실패 흐름을 눌러 보려면 localStorage의 ureka.mock.scenario 값을 바꾼다 */
export function getMockChatScenario(): MockChatScenario {
  return (readStorage(SCENARIO_KEY) as MockChatScenario | null) ?? 'success';
}

export function getMockChatDelay() {
  return Number(readStorage(DELAY_KEY) ?? 0);
}
