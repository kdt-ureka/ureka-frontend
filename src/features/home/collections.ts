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
      '폭군의 셰프',
      '라이어',
      '사랑이 온다',
      '굿파트너',
      '서울 자가에 대기업 다니는 김 부장 이야기',
      '중증외상센터',
      '가족관계증명서',
      '선재 업고 튀어',
      '미스터리 수사단',
    ],
    /** 예비 그림은 원래 그 작품의 그림만 쓴다. DB 작품으로 바꾼 칸은 서버 포스터만 쓴다 */
    artworkSlots: {
      '100일의 거짓말': 1,
      라이어: 3,
      '사랑이 온다': 4,
      굿파트너: 5,
      가족관계증명서: 9,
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
      '겨울왕국',
      '나 홀로 집에',
    ],
    artworkSlots: Object.fromEntries(
      [
        '러브레터',
        '윤희에게',
        '캐롤',
        '이터널 선샤인',
        '도깨비',
        '작은 아씨들',
        '해리 포터와 마법사의 돌',
        '로맨틱 홀리데이',
        '겨울왕국',
      ].map((title, index) => [title, index + 1]),
    ),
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
      '청설',
      '패스트 라이브즈',
      '스물다섯 스물하나',
      '유열의 음악앨범',
      '그 해 우리는',
      '나의 소녀시대',
      '사일런트',
    ],
    artworkSlots: Object.fromEntries(
      [
        '퍼스트 러브 하츠코이',
        '20세기 소녀',
        '클래식',
        null,
        '패스트 라이브즈',
        '스물다섯 스물하나',
        '유열의 음악앨범',
        '그 해 우리는',
        '나의 소녀시대',
        '사일런트',
      ].flatMap((title, index) => (title ? [[title, index + 1]] : [])),
    ),
    previewSituations: { '퍼스트 러브 하츠코이': '첫사랑의 기억을 떠올리고 싶을 때' },
  },
  {
    id: 'world-series',
    title: '전 세계가 열광한 시리즈 TOP 10',
    tags: ['미국', '한국', '스페인'],
    titles: [
      '기묘한 이야기',
      '오징어 게임',
      '셜록',
      '웬즈데이',
      '종이의 집',
      '브레이킹 배드',
      '브리저튼',
      '워킹 데드',
      '엄브렐러 아카데미',
      '로키',
    ],
    artworkSlots: { '기묘한 이야기': 1, '오징어 게임': 2, 웬즈데이: 4, '종이의 집': 5, '브레이킹 배드': 6, 브리저튼: 7, '워킹 데드': 8 },
    releaseYears: { 셜록: 2010 },
  },
];
