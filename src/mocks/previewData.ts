// 숏츠, 평가, Top 10, 에디터 추천의 시연용 고정 데이터. API가 없어서 화면만 보여 준다. 실제 데이터가 아니다.

export const editors = [
  {
    title: '빗소리가 배경음이 되는 영화들',
    tags: ['비 오는 날', '영화', '2시간 이내'],
    comment: '후보 40여 편을 다시 보고 8편만 남겼어요. 대사보다 소리로 감정을 끌고 가서, 빗소리와 겹쳐도 몰입이 깨지지 않아요.',
    editor: '유레카 에디터 A · 사운드 연출 10년',
    count: 8,
  },
  {
    title: '한 화 안에 이야기가 닫히는 시리즈',
    tags: ['퇴근길', '시리즈', '회당 30분'],
    comment: '회차 구성을 하나씩 뜯어보고, 다음 화로 미루는 엔딩은 뺐어요. 30분 안에 한 이야기가 끝나는 작품만 담았어요.',
    editor: '유레카 에디터 B · 드라마 작가 출신',
    count: 6,
  },
  {
    title: '1화의 떡밥을 끝까지 회수하는 미스터리',
    tags: ['주말 정주행', '미스터리', '시즌 완결'],
    comment: '1화의 복선이 마지막 화에서 회수되는지 끝까지 확인했어요. 열린 결말이나 미완결 시즌은 제외했어요.',
    editor: '유레카 에디터 C · 미스터리 평론 8년',
    count: 5,
  },
];

export type TopTenItem = {
  contentId?: string;
  title: string;
  meta: string;
  poster: string;
};

export const ottTabs = [
  { id: 'netflix', label: '넷플릭스' },
  { id: 'tving', label: '티빙' },
  { id: 'coupangplay', label: '쿠팡플레이' },
  { id: 'disneyplus', label: '디즈니+' },
  { id: 'wavve', label: '웨이브' },
  { id: 'watcha', label: '왓챠' },
  { id: 'laftel', label: '라프텔' },
] as const;

export const figmaTopTen: TopTenItem[] = [
  { title: '기생충', meta: '영화 · 2019', poster: 'poster-8.webp' },
  { title: '인터스텔라', meta: '영화 · 2014', poster: 'poster-7.webp' },
  { title: '올드보이', meta: '영화 · 2003', poster: 'poster-6.webp' },
  { title: '다크 나이트', meta: '영화 · 2008', poster: 'poster-5.webp' },
  { title: '타이타닉', meta: '영화 · 1997', poster: 'poster-4.webp' },
  { title: '더 글로리', meta: '시리즈 · 2022', poster: 'poster-2.webp' },
  { title: '오징어 게임', meta: '시리즈 · 2021', poster: 'poster-1.webp' },
];

// The mock API exposes one detail record for each OTT. Append it to the
// Figma Top 10 visuals so the full list remains visible while only known
// records receive a detail link.
export const mockTopTenByOtt: Record<string, TopTenItem> = {
  netflix: { contentId: 'content-1', title: '동네 한 바퀴 식당', meta: '예능 · 2025', poster: 'poster-8.webp' },
  tving: { contentId: 'content-1', title: '동네 한 바퀴 식당', meta: '예능 · 2025', poster: 'poster-8.webp' },
  coupangplay: { contentId: 'content-4', title: '퇴근길 로맨스', meta: '영화 · 2025', poster: 'poster-3.webp' },
  disneyplus: { contentId: 'content-6', title: '시간의 조각', meta: '시사·교양 · 2025', poster: 'poster-4.webp' },
  wavve: { contentId: 'content-3', title: '데드라인', meta: '영화 · 2025', poster: 'poster-6.webp' },
  watcha: { contentId: 'content-2', title: '오늘은 한끼만 먹어라', meta: '영화 · 2025', poster: 'poster-2.webp' },
  laftel: { contentId: 'content-5', title: '한여름 별빛 모험단', meta: '애니메이션 · 2025', poster: 'poster-1.webp' },
};

export type Pending = { id: string; title: string; date: string; poster: string; label: string };
export type Completed = Pending & { rating: number; review: string };

export const initialPending: Pending[] = [
  { id: 'commute', title: '출근은 내일', date: '2026/10/28', poster: '/assets/figma/home/poster-6.webp', label: '어제 본' },
  { id: 'deadline', title: '데드라인', date: '2026/10/01', poster: '/assets/figma/content/poster-3.webp', label: '지난주 본' },
  { id: 'squid', title: '오징어 게임', date: '2026/10/24', poster: '/assets/figma/home/poster-7.webp', label: '지난주 본' },
  { id: 'parasite', title: '기생충', date: '2026/10/15', poster: '/assets/figma/home/poster-1.webp', label: '2주 전 본' },
];
export const initialCompleted: Completed[] = [
  { ...initialPending[1], rating: 4, review: '퇴근길에 한 화씩 끊어 보기 딱 좋았어요.' },
  { ...initialPending[2], rating: 5, review: '1화부터 끝까지 긴장감이 떨어지지 않아요. 주말에 몰아 보기 좋아요.' },
  { ...initialPending[3], rating: 5, review: '' },
  {
    id: 'glory',
    title: '더 글로리',
    date: '2026/10/12',
    poster: '/assets/figma/home/poster-5.webp',
    label: '',
    rating: 3,
    review: '호불호는 있겠지만 연출과 연기가 탄탄해서 끝까지 보게 돼요.',
  },
  {
    id: 'dark-knight',
    title: '다크 나이트',
    date: '2026/10/05',
    poster: '/assets/figma/home/poster-4.webp',
    label: '',
    rating: 4,
    review: '다시 봐도 장면은 압도적이에요.',
  },
];

export const shorts = [
  {
    image: '/assets/figma/shorts/short-1.png',
    match: '재밌게 본 ‘오늘도 한끼’와 비슷해요',
    title: '출근은 내일',
    meta: '심리 묘사가 정교한 · 로맨스 · 드라마',
    description:
      '첫 출근 날 벌어진 예상치 못한 대참사. 우연히 한집에 살게 된 세 남녀의 아슬아슬한 동거가 시작된다. 서로 다른 상처와 비밀을 가진 세 사람은 점차 얽혀가는 감정 속에서 사랑과 성장의 의미를 찾아간다.',
  },
  {
    image: '/assets/figma/shorts/short-2.png',
    match: '재밌게 본 ‘오늘도 한끼’와 비슷해요',
    title: '출근은 내일',
    meta: '심리 묘사가 정교한 · 로맨스 · 드라마',
    description: '한 장면을 더 보고 다음 숏츠로 넘어가 보세요.',
  },
] as const;

export const discoveredWorks = [
  ['기생충', '영화 · 2019', 'poster-8.webp'],
  ['인터스텔라', '영화 · 2014', 'poster-7.webp'],
  ['올드보이', '영화 · 2003', 'poster-6.webp'],
  ['다크 나이트', '영화 · 2008', 'poster-5.webp'],
  ['다크 나이트', '영화 · 2008', 'poster-5.webp'],
];
