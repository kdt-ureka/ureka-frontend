// 백엔드 계약을 프론트가 가정하는 지점을 모은 파일. 계약이 바뀌면 여기부터 고친다.
// 기준: ureka_API명세서_v1.0. 바뀌면 이 파일과 src/mocks를 함께 고친다.

export const API_ORIGIN: string = import.meta.env.VITE_API_BASE_URL ?? '';

const AUTH = '/api/auth/v1';
const CHAT = '/api/chat/v1';
const CONTENT = '/api/content/v1';

const id = encodeURIComponent;

export const endpoints = {
  guestTokens: `${AUTH}/guest-tokens`,
  tokenRefresh: `${AUTH}/token/refresh`,
  logout: `${AUTH}/logout`,
  accountAvailability: `${AUTH}/account-availability`,
  emailVerifications: `${AUTH}/email-verifications`,
  emailVerificationConfirmation: (verificationId: string) => `${AUTH}/email-verifications/${id(verificationId)}/confirmation`,
  usernameLookups: `${AUTH}/username-lookups`,
  passwordResets: `${AUTH}/password-resets`,
  users: `${AUTH}/users`,
  login: `${AUTH}/login`,
  ssoAuthorize: (provider: string) => `${AUTH}/sso/${id(provider)}/authorize`,
  ssoSignup: `${AUTH}/sso/signup`,
  me: `${AUTH}/users/me`,
  terms: `${AUTH}/terms`,
  termChanges: `${AUTH}/terms/changes`,
  personas: `${CHAT}/personas`,
  persona: (personaId: string) => `${CHAT}/personas/${id(personaId)}`,
  activity: `${CHAT}/users/me/activity`,
  preferences: `${CHAT}/users/me/preferences`,
  recommendations: `${CHAT}/recommendations`,
  personaConversation: (personaId: string) => `${CHAT}/personas/${id(personaId)}/conversation`,
  conversations: `${CHAT}/conversations`,
  conversation: (conversationId: string) => `${CHAT}/conversations/${id(conversationId)}`,
  conversationChatRequests: `${CHAT}/conversations/chat-requests`,
  conversationMessages: (conversationId: string) => `${CHAT}/conversations/${id(conversationId)}/messages`,
  messageQuota: `${CHAT}/message-quota`,
  ignoredContent: (contentId: string) => `${CHAT}/users/me/ignored-contents/${id(contentId)}`,
  watchClicks: (contentId: string) => `${CHAT}/contents/${id(contentId)}/watch-clicks`,
  chatRequests: (personaId: string) => `${CHAT}/personas/${id(personaId)}/chat-requests`,
  chatRequest: (chatRequestId: string) => `${CHAT}/chat-requests/${id(chatRequestId)}`,
  agentJudgments: `${CHAT}/agent/judgments`,
  agentOfferChatRequests: (offerId: string) => `${CHAT}/agent/offers/${id(offerId)}/chat-requests`,
  catalogs: `${CONTENT}/catalogs`,
  content: (contentId: string) => `${CONTENT}/contents/${id(contentId)}`,
  myRating: (contentId: string) => `${CONTENT}/contents/${id(contentId)}/my-rating`,
  ratings: `${CONTENT}/users/me/ratings`,
  ratingEligibleContents: `${CONTENT}/users/me/rating-eligible-contents`,
  search: `${CONTENT}/search`,
  popularSearches: `${CONTENT}/popular-searches`,
  similarContents: (contentId: string) => `${CONTENT}/contents/${id(contentId)}/similar`,
  topContents: `${CONTENT}/top-contents`,
  personContents: (personId: string) => `${CONTENT}/people/${id(personId)}/contents`,
  recentSearches: `${CONTENT}/users/me/recent-searches`,
  recentSearch: (recentSearchId: string) => `${CONTENT}/users/me/recent-searches/${id(recentSearchId)}`,
  publicNotice: '/api/admin/v1/public-notice',
};

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export type RatingSort = 'created-desc' | 'rating-desc' | 'rating-asc' | 'release-desc';

export interface RatingContent {
  title: string;
  posterUrl: string | null;
  releaseDate: string | null;
}

export interface RatingEligibleContent {
  contentId: string;
  firstClickedAt: string;
  content: RatingContent;
}

export interface MyRating {
  contentId: string;
  rating: number;
  reviewText: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MyRatingsPage {
  items: Array<MyRating & { content: RatingContent }>;
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface SaveRatingBody {
  rating: number;
  reviewText?: string | null;
}

export interface User {
  userId: string;
  /** 소셜 계정은 아이디가 없다 */
  username: string | null;
  nickname: string;
  /** 소셜 계정은 제공자가 이메일을 주지 않으면 없다 */
  email: string | null;
}

export interface AccessToken {
  accessToken: string;
  expiresAt: string;
}

export interface AuthResult extends AccessToken {
  user: User;
  nextPath: string;
}

export interface Term {
  termId: string;
  code: string;
  title: string;
  required: boolean;
  version: string;
  /** 없으면 본문을 화면에서 바로 보여 준다 */
  contentUrl: string | null;
  body: string;
}

export interface TermChange {
  termId: string;
  title: string;
  version: string;
  changedAt: string;
}

export interface Agreement {
  termId: string;
  agreed: boolean;
}

export interface CatalogItem {
  id: string;
  label: string;
}

export interface Genre extends CatalogItem {
  contentTypeId: string;
}

export interface CatalogOtt {
  ottProviderId: string;
  label: string;
}

export interface ContentType {
  contentTypeId: string;
  name: string;
  /** false면 준비 중이라 고를 수 없다 */
  available: boolean;
}

export interface Catalogs {
  contentTypes: ContentType[];
  genres: Genre[];
  otts: CatalogOtt[];
  eras: CatalogItem[];
  situations: CatalogItem[];
  moods: CatalogItem[];
  /** 선호 국가 선택지(#157, 구현 전 계약). 국가를 돌려주지 않는 구버전 content에서는 없다 */
  countries?: CatalogCountry[];
}

export interface CatalogCountry {
  /** ISO 3166-1 대문자 2자 */
  code: string;
  label: string;
}

export interface Preferences {
  genreIds: string[];
  ottProviderIds: string[];
  eraIds: string[];
  /** 선호 국가(#157, 구현 전 계약). chat이 저장·조회를 켜기 전에는 오지 않는다 */
  countryCodes?: string[];
}

export interface Persona {
  personaId: string;
  type: 'SYSTEM' | 'CUSTOM';
  name: string;
  description: string | null;
  preferences: Preferences | null;
}

export interface PersonaList {
  systemPersonas: Persona[];
  customPersona: Persona | null;
}

export interface Conversation {
  conversationId: string;
  personaId: string;
  lastMessageAt?: string | null;
}

/** 시청처 모델에는 링크가 없다. 링크는 클릭 기록 응답(WatchClick)으로 받는다 */
export interface WatchProvider {
  ottProviderId: string;
  name: string;
  available: boolean;
}

export interface WatchClick {
  contentId: string;
  ottProviderId: string;
  targetUrl: string;
  watched: boolean;
}

export interface ExternalRating {
  source: string;
  value: number;
  maxValue: number;
}

export interface ContentSummary {
  contentId: string;
  title: string;
  originalTitle?: string | null;
  releaseYear: number | null;
  contentTypeId: string;
  genreIds: string[];
  runtimeMinutes: number | null;
  description: string | null;
  posterUrl: string | null;
  certification?: string | null;
}

export interface Person {
  personId: string;
  name: string;
}

/** 출연진 한 명. 배역과 사진은 수집된 작품에만 있다 */
export interface CastMember extends Person {
  characterName?: string | null;
  profileUrl?: string | null;
  isMajorCast?: boolean;
}

/** 작품의 대표 영상(예고편 → 티저 → 클립 순으로 고른 1개). site가 YouTube면 key로 화면 안에서 재생한다 */
export interface ContentVideo {
  site: string;
  key: string;
  name: string;
  type: string;
  url: string;
}

/** 아래 선택 칸은 서버가 아직 주지 않거나 수집된 값이 없으면 비어 있다 */
export interface ContentDetail extends ContentSummary {
  /** 상세 상단에 쓰는 가로 그림 */
  backdropUrl?: string | null;
  cast: CastMember[];
  directors: Person[];
  watchProviders: WatchProvider[];
  tagline?: string | null;
  /** 화면 선택지에 없는 장르까지 담은 한국어 장르 이름 */
  genreNames?: string[];
  /** 제작 국가 코드(ISO 3166-1, 예: KR) */
  countryCodes?: string[];
  /** 수집한 외부 평점(10점 만점). 투표가 없으면 둘 다 null */
  voteAverage?: number | null;
  voteCount?: number | null;
  numberOfSeasons?: number | null;
  numberOfEpisodes?: number | null;
  creators?: Person[];
  video?: ContentVideo | null;
  /** 그 작품을 보기 좋은 상황 문장(구현 전 계약, ureka-docs#133). 없으면 빈 배열 */
  situations?: string[];
}

export type SearchHit = { type: 'CONTENT'; id: string; title: string } | { type: 'ACTOR' | 'DIRECTOR'; id: string; name: string };

/** API-CONTENT-010 · 홈 인기 TOP 10의 한 줄 */
export interface TopContent {
  rank: number;
  content: ContentSummary;
}

/** 전 집계 대비 순위 변화. 콘텐츠 API가 아직 주지 않아 없으면 ‘-’로 그린다 */
export type RankChange = 'NEW' | 'UP' | 'DOWN' | 'SAME';

export interface PopularSearch {
  rank: number;
  query: string;
  change?: RankChange | null;
}

export interface PublicNotice {
  message: string;
  updatedAt: string;
}

export interface RecentSearch {
  recentSearchId: string;
  query: string;
  searchedAt: string;
}

export interface RecommendationItem {
  content: ContentSummary;
  reason: string;
  watchProviders: WatchProvider[];
  externalRating: ExternalRating | null;
}

/** 값이 없는 키는 조건을 바꾸지 않고, 빈 배열은 선택 해제다 */
export interface ChatConditions {
  situationIds?: string[];
  moodIds?: string[];
  minRuntimeMinutes?: number;
  maxRuntimeMinutes?: number;
  excludeWatched?: boolean;
}

export interface Quota {
  limit: number;
  used: number;
  remaining: number;
  resetsAt: string;
}

export interface MessageQuota {
  chatQuota: Quota;
  genreRecommendationQuota: Quota;
}

export interface RecommendationResult {
  recommendationId: string;
  personaId: string;
  // openapi-typescript 도입 시 이 타입들을 생성물로 교체한다.
  items: RecommendationItem[];
  shortage: boolean;
  aiGenerated: boolean;
  createdAt: string;
}

type ProcessingStatus = 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface Message {
  messageId: string;
  role: 'USER' | 'ASSISTANT';
  text: string;
  status: ProcessingStatus;
  recommendation: RecommendationResult | null;
  createdAt: string;
}

/** 복구 조회에는 답변 본문이 없다. 끝난 요청의 답변은 메시지 목록에서 다시 읽는다 */
export interface ChatRequest {
  chatRequestId: string;
  conversationId?: string;
  /** Agent 첫 추천은 사용자 메시지가 없어 null이다(API-CHAT-015, docs #186) */
  userMessageId?: string | null;
  status: ProcessingStatus;
  quotaCharged?: boolean;
  /** 완료된 요청의 답변. Agent 결과 화면은 여기의 추천 카드를 쓴다(docs #186 완료 응답 예시) */
  assistantMessage?: Message | null;
  error?: { code: string; message: string } | null;
}

/** API-CHAT-018 방문 판단 요청 본문(체류시간 Agent 계약 · INT-AGENT-001 기록 형식) */
export interface AgentVisitRecord {
  visitId: string;
  openedContents: Array<{ contentId: string; source: 'SEARCH' | 'PERSON' | 'OTHER'; personId: string | null }>;
  clickedPeople: Array<{ personId: string; count: number }>;
  searchCount: number;
}

/** API-CHAT-018 응답. 같은 방문이 처리 중이면 202 · PROCESSING */
export type AgentJudgment =
  | { action: 'NONE' }
  | { action: 'RECOMMEND'; offerId: string; expiresAt: string; keyword: { type: 'GENRE' | 'PERSON'; name: string } }
  | { status: 'PROCESSING' };

export type ChatStreamEvent =
  | {
      event: 'accepted';
      data: { requestId: string; chatRequestId: string; conversationId: string; userMessageId: string; quota: Quota; quotaCharged: true };
    }
  | { event: 'delta'; data: { chatRequestId: string; text: string } }
  | { event: 'result'; data: { chatRequestId: string; recommendation: RecommendationResult } }
  | { event: 'done'; data: { chatRequestId: string; assistantMessageId: string; quotaCharged: true } }
  | { event: 'error'; data: { chatRequestId: string; code: string; message: string; quotaCharged: true } };
