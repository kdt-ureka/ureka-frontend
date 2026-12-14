import type { Catalogs, ContentDetail, ExternalRating, Person, Persona, Term, User, WatchProvider } from '@/app/api/contract';

// 화면을 눌러 보기 위한 가짜 데이터. 실제 작품이 아니다.
const provider = (ottProviderId: string, name: string, available = true): WatchProvider => ({ ottProviderId, name, available });

export const catalogs: Catalogs = {
  contentTypes: [
    { contentTypeId: 'type-movie-drama', name: '영화·드라마', available: true },
    { contentTypeId: 'type-animation', name: '애니메이션', available: true },
    { contentTypeId: 'type-variety', name: '예능', available: true },
    { contentTypeId: 'type-documentary', name: '시사·교양', available: true },
    { contentTypeId: 'type-show', name: '공연', available: false },
  ],
  genres: [
    { id: 'genre-romance', label: '로맨스', contentTypeId: 'type-movie-drama' },
    { id: 'genre-comedy', label: '코미디', contentTypeId: 'type-movie-drama' },
    { id: 'genre-thriller', label: '스릴러', contentTypeId: 'type-movie-drama' },
    { id: 'genre-action', label: '액션', contentTypeId: 'type-movie-drama' },
    { id: 'genre-family', label: '가족', contentTypeId: 'type-animation' },
    { id: 'genre-fantasy', label: '판타지', contentTypeId: 'type-animation' },
    { id: 'genre-talk', label: '토크', contentTypeId: 'type-variety' },
    { id: 'genre-travel', label: '여행', contentTypeId: 'type-variety' },
    { id: 'genre-history', label: '역사', contentTypeId: 'type-documentary' },
    { id: 'genre-concert', label: '콘서트', contentTypeId: 'type-show' },
  ],
  otts: [
    { ottProviderId: 'netflix', label: '넷플릭스' },
    { ottProviderId: 'tving', label: '티빙' },
    { ottProviderId: 'coupangplay', label: '쿠팡플레이' },
    { ottProviderId: 'disneyplus', label: '디즈니+' },
    { ottProviderId: 'wavve', label: '웨이브' },
    { ottProviderId: 'watcha', label: '왓챠' },
    { ottProviderId: 'laftel', label: '라프텔' },
  ],
  eras: [
    { id: 'era-2020', label: '2020년대' },
    { id: 'era-2010', label: '2010년대' },
    { id: 'era-2000', label: '2000년대' },
    { id: 'era-1990', label: '1990년대' },
    { id: 'era-any', label: '상관없어요' },
  ],
  situations: [
    { id: 'situation-meal', label: '밥 먹으면서' },
    { id: 'situation-bed', label: '자기 전에' },
    { id: 'situation-movie', label: '영화 한 편' },
    { id: 'situation-weekend', label: '주말 정주행' },
    { id: 'situation-together', label: '같이 볼 거' },
    { id: 'situation-any', label: '아무거나' },
  ],
  moods: [
    { id: 'mood-happy', label: '기쁠 때' },
    { id: 'mood-down', label: '우울할 때' },
    { id: 'mood-sad', label: '슬플 때' },
    { id: 'mood-angry', label: '화가 날 때' },
    { id: 'mood-comfort', label: '위로가 필요한' },
  ],
  // 선호 국가 선택지(#157 계약, content가 돌려주기 전에는 실제 응답에 없다)
  countries: [
    { code: 'KR', label: '한국' },
    { code: 'US', label: '미국' },
    { code: 'JP', label: '일본' },
    { code: 'CN', label: '중국' },
    { code: 'GB', label: '영국' },
    { code: 'FR', label: '프랑스' },
    { code: 'CA', label: '캐나다' },
    { code: 'HK', label: '홍콩' },
  ],
};

export const systemPersonas: Persona[] = [
  {
    personaId: 'system-rekkang',
    type: 'SYSTEM',
    name: '렉캉이',
    description: '상황이나 분위기만 말해도 찾아주는 AI 페르소나',
    preferences: null,
  },
];

const person = (personId: string, name: string): Person => ({ personId, name });

/** 평점은 작품 상세가 아니라 추천 결과에만 실린다 */
export interface MockContent extends ContentDetail {
  externalRating: ExternalRating | null;
}

function content(
  contentId: string,
  title: string,
  contentTypeId: string,
  genreIds: string[],
  runtimeMinutes: number | null,
  watchProviders: WatchProvider[],
): MockContent {
  return {
    contentId,
    title,
    originalTitle: null,
    releaseYear: 2025,
    contentTypeId,
    genreIds,
    runtimeMinutes,
    description: `${title}의 가상 줄거리입니다.`,
    posterUrl: null,
    backdropUrl: null,
    certification: '12',
    cast: [person('person-kim', '김하늘')],
    directors: [person('person-jung', '정민호')],
    watchProviders,
    externalRating: contentId === 'content-1' ? { source: '가짜 평점', value: 4.3, maxValue: 5 } : null,
  };
}

export const contents: MockContent[] = [
  content('content-1', '동네 한 바퀴 식당', 'type-variety', ['genre-talk'], 28, [
    provider('netflix', '넷플릭스'),
    provider('tving', '티빙'),
  ]),
  content('content-2', '오늘은 한끼만 먹어라', 'type-movie-drama', ['genre-comedy'], 104, [provider('watcha', '왓챠')]),
  content('content-3', '데드라인', 'type-movie-drama', ['genre-thriller'], 118, [provider('wavve', '웨이브')]),
  content('content-4', '퇴근길 로맨스', 'type-movie-drama', ['genre-romance'], 96, [provider('coupangplay', '쿠팡플레이')]),
  content('content-5', '한여름 별빛 모험단', 'type-animation', ['genre-fantasy'], 88, [provider('laftel', '라프텔')]),
  content('content-6', '시간의 조각', 'type-documentary', ['genre-history'], null, [provider('disneyplus', '디즈니+', false)]),
  content('content-7', '링크 없는 작품', 'type-show', ['genre-concert'], 60, []),
];

export const editorialContents: MockContent[] = [
  {
    ...content('editorial-big-fish', '빅 피쉬', 'type-movie-drama', ['genre-fantasy'], 125, []),
    releaseYear: 2003,
    posterUrl: '/assets/figma/discover/fish-poster.webp',
    backdropUrl: '/assets/figma/discover/fish-still.webp',
    cast: [],
    directors: [],
  },
  {
    ...content('editorial-pride', '오만과 편견', 'type-movie-drama', ['genre-romance'], 129, []),
    releaseYear: 2005,
    posterUrl: '/assets/figma/discover/pride-poster.webp',
    backdropUrl: '/assets/figma/discover/pride-still.webp',
    cast: [],
    directors: [],
  },
  {
    ...content('editorial-mood', '화양연화', 'type-movie-drama', ['genre-romance'], 98, []),
    releaseYear: 2000,
    posterUrl: '/assets/figma/discover/mood-poster.webp',
    backdropUrl: '/assets/figma/discover/mood-still.webp',
    cast: [],
    directors: [],
  },
];

export const seedUser: User & { password: string } = {
  userId: 'mock-user',
  username: 'ureka',
  nickname: '규',
  email: 'mock@example.com',
  password: 'ureka12345',
};

export const terms: Term[] = [
  {
    termId: 'term-service',
    code: 'SERVICE',
    version: '1.0',
    title: '서비스 이용약관',
    required: true,
    contentUrl: null,
    body: '가짜 service 약관 본문입니다.',
  },
  {
    termId: 'term-privacy',
    code: 'PRIVACY',
    version: '1.0',
    title: '개인정보 처리방침',
    required: true,
    contentUrl: null,
    body: '가짜 privacy 약관 본문입니다.',
  },
  {
    termId: 'term-marketing',
    code: 'MARKETING',
    version: '1.0',
    title: '마케팅 정보 수신',
    required: false,
    contentUrl: null,
    body: '가짜 marketing 약관 본문입니다.',
  },
];

export const MOCK_EMAIL_CODE = '123456';
