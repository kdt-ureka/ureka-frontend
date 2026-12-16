export interface HomeCollection {
  id: string;
  title: string;
  tags: readonly string[];
  titles: readonly string[];
  artworkSlots?: Readonly<Partial<Record<string, number>>>;
  /** 같은 제목의 작품이 여럿일 때 PD가 정한 공개 연도 */
  releaseYears?: Readonly<Partial<Record<string, number>>>;
  previewSituations?: Partial<Record<string, string>>;
}

export const homeCollections: readonly HomeCollection[] = [
  {
    id: 'top-ten',
    title: '너 그거 봤어? 지금 화제작 Top 10',
    tags: ['요즘이거봐야함', '12월 화제작'],
    titles: [
      '100일의 거짓말',
      '재혼 황후',
      '라이어',
      '사랑이 온다',
      '굿 파트너',
      '직장인들',
      '푸른길',
      '가족관계증명서',
      '대리수능',
      '대탈출: 도시괴담',
    ],
    artworkSlots: {
      '100일의 거짓말': 1,
      '재혼 황후': 8,
      라이어: 3,
      '사랑이 온다': 4,
      '굿 파트너': 5,
      직장인들: 6,
      푸른길: 7,
      가족관계증명서: 9,
      대리수능: 10,
      '대탈출: 도시괴담': 11,
    },
    releaseYears: { 라이어: 2026, 가족관계증명서: 2026 },
  },
  {
    id: 'winter',
    title: '겨울감이 느껴지는 작품 TOP 10',
    tags: ['눈 내리는 풍경', '차가운 공기'],
    titles: [
      '러브레터',
      '윤희에게',
      '캐롤',
      '이터널 선샤인',
      '도깨비',
      '작은 아씨들',
      '해리 포터와 마법사의 돌',
      '로맨틱 홀리데이',
      '겨울 왕국',
      '폴라 익스프레스',
    ],
    releaseYears: { '작은 아씨들': 2019 },
  },
  {
    id: 'first-love',
    title: '첫사랑때문에 울어 본 사람',
    tags: ['첫사랑 연애', '청춘그리고낭만', '그시절연애'],
    titles: [
      '퍼스트 러브 하츠코이',
      '20세기 소녀',
      '클래식',
      '여명 10년',
      '패스트 라이브즈',
      '스물다섯 스물하나',
      '유열의 음악앨범',
      '그해 우리는',
      '나의 소녀시대',
      '사일런트',
    ],
    previewSituations: { '퍼스트 러브 하츠코이': '첫사랑의 기억을 떠올리고 싶을 때' },
  },
  {
    id: 'world-series',
    title: '전 세계가 열광한 시리즈 TOP 10',
    tags: ['미국', '한국', '스페인'],
    titles: [
      '기묘한 이야기',
      '오징어 게임',
      '왕좌의 게임',
      '웬즈데이',
      '종이의 집',
      '브레이킹 배드',
      '브리저튼',
      '워킹 데드',
      '더보이즈',
      '더 라스트 오브 어스',
    ],
  },
];
