export const discoverArtwork = '/assets/figma/discover/';
const homeArtwork = '/assets/figma/home/editor/';

export interface EditorialWork {
  title: string;
  year: number;
  still: string;
  /** 본문 그림 칸(745×330) 안에서 그림이 놓이는 자리(px). Figma 시안의 자른 위치·크기 그대로 */
  stillFrame: { left: number; top: number; width: number; height: number };
  /** 관련 컨텐츠 포스터. 시안에 포스터가 없으면 비워 두고 빈 칸을 보여 준다 */
  poster?: string;
  /** 관련 컨텐츠 메타 앞부분. 기본 '영화' */
  kind?: string;
}

export interface EditorialSection {
  work: EditorialWork;
  heading: string;
  /** Figma에서 작품명 뒤 ‘:’ 앞에서 줄을 바꾼 제목 (여섯 번째 아티클 03) */
  headingBreak?: boolean;
  /** 스틸 출처. 그림 아래 '출처 : 이름'으로 붙는다 */
  /** prefix 기본 '출처'. 링크가 없으면 글자만 */
  credit?: { label: string; href?: string; prefix?: string };
  /** 작품 대사(Quattrocento)와 아래 번역(또는 Editor's note). lang 기본 'en' */
  quote?: { lines: string[]; translation: string; lang?: string };
  paragraphs: string[];
}

/** 본문 끝 맺음말. 굵게 표시할 부분은 { strong }으로 나눈다 */
export type EditorialRichText = Array<string | { strong: string }>;

export interface EditorialArticle {
  slug: string;
  title: string;
  lines: [string, string];
  summary: string;
  /** 상세 화면 배너 아래 소개 글. 없으면 summary를 쓴다 */
  intro?: string;
  closing?: EditorialRichText;
  cover: string;
  banner: string;
  thumbnail: string;
  position: string;
  author: string;
  published: string;
  views: number;
  tags: string[];
  sections: EditorialSection[];
  /** 관련 컨텐츠가 본문 작품과 다를 때만 적는다 (Figma 다섯 번째 아티클: 아비정전 대신 해피 투게더) */
  related?: Array<Pick<EditorialWork, 'title' | 'year' | 'poster' | 'kind'>>;
}

const bigFish: EditorialWork = {
  title: '빅 피쉬',
  year: 2003,
  still: 'fish-still.webp',
  stillFrame: { left: 0, top: -105.86, width: 799.4, height: 591.4 },
  poster: 'fish-poster.webp',
};
const pride: EditorialWork = {
  title: '오만과 편견',
  year: 2005,
  still: 'pride-still.webp',
  stillFrame: { left: 0, top: -9, width: 766, height: 383 },
  poster: 'pride-poster.webp',
};
const mood: EditorialWork = {
  title: '화양연화',
  year: 2000,
  still: 'mood-still.webp',
  stillFrame: { left: -18, top: -70.8, width: 812, height: 541 },
  poster: 'mood-poster.webp',
};

/** 본문 그림을 시안에서 보이는 칸(745×330) 그대로 잘라 둔 경우 */
const fullStill = { left: 0, top: 0, width: 745, height: 330 };

// 운영진 포스팅, 조회수 및 태그 API가 생길 때까지 쓰는 화면용 데이터다.
export const featuredArticles: EditorialArticle[] = [
  {
    slug: 'films-that-stay-with-you',
    title: '좋아한다는 말보다 오래 남는 영화들',
    lines: ['좋아한다는', '말보다 오래 남는 영화들'],
    // 목록 카드 문구·태그는 SHORTS-002(5958:92099) 시안 그대로
    summary: '막연하게 느끼고 있던 감정을 한 문장으로 설명해 주는 순간, 나도 모르게 재생을 멈추게 되는 작품들을 모았어요',
    // 아래 소개·본문·출처·관련 설명은 Figma 4778:35166 시안 문구 그대로다.
    intro:
      '수선화로 가득한 마당, 마차 옆에서 잠깐 맞닿은 손, 국수를 사러 내려가는 계단.\n사랑을 떠올리면 대사보다 이런 장면들이 먼저 생각나는 영화가 있어요.\n이번 컬렉션에는 마음이 저마다 다른 크기와 속도로 드러나는 세 편을 골랐습니다.',
    closing: [
      '오늘 한 편만 고른다면,  기분이 환해지는 쪽은 ',
      { strong: '〈빅 피쉬〉' },
      '\n사소한 몸짓 하나에 설레고 싶은 날엔 ',
      { strong: '〈오만과 편견〉' },
      '\n보고 나서도 한동안 음악이 귀에 맴도는 영화를 원한다면',
      { strong: '〈화양연화〉' },
      '를 추천해요.\n세 편 중 어느 쪽이든, 영화가 끝나고 제일 먼저 떠오르는 장면이 무엇인지 한 번 떠올려 보세요.',
    ],
    cover: homeArtwork + 'lasting.webp',
    banner: discoverArtwork + 'lasting-banner.webp',
    thumbnail: discoverArtwork + 'article-memory.webp',
    position: 'center 6%',
    author: '김성화',
    published: '2026-12-04',
    views: 1240,
    tags: ['설레고 싶은 날', '영화', '로맨스'],
    sections: [
      {
        work: bigFish,
        heading: '온 마당이 노랗게 물든 날',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/587' },
        quote: {
          lines: ['“You don\'t even know me.”', '“I have the rest of my life to find out.”'],
          translation: '당신은 나를 잘 모르잖아요. 앞으로 평생 알아가면 되죠.',
        },
        paragraphs: [
          '아버지 에드워드는 자기 인생을 이야기할 때마다 현실보다 조금 더 큰 세상을 만들어냅니다. 아들 윌은 그 이야기들 속에서 자신이 몰랐던 아버지의 모습을 더듬어 가죠. 그중에서도 젊은 에드워드가 산드라의 집 앞을 노란 수선화로 가득 채우는 장면은, 아버지가 왜 평생 이야기를 그렇게 크게 했는지 조금은 알 것 같은 순간이에요.',
          '좋아하는 꽃 한 송이를 기억해 주는 것만으로도 마음이 쓰이는데, 팀 버튼은 그 마음을 마당 하나만큼 키워버립니다. 이 장면의 설렘은 꽃의 숫자보다, 창밖을 내다본 산드라가 잠깐 말을 잊은 듯 서 있는 데 있어요.',
        ],
      },
      {
        work: pride,
        heading: '손을 놓고 난 다음',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/4348' },
        quote: { lines: ['“You have bewitched me, body and soul.”'], translation: '당신은 내 몸과 영혼을 모두 사로잡았어요.' },
        paragraphs: [
          '엘리자베스는 무뚝뚝한 다아시를 오만하다고 여깁니다. 두 사람은 만날 때마다 서로를 곧잘 오해하고, 정작 마음이 움직인 순간에는 그걸 인정하는 데 서툴러요.',
          '다아시가 엘리자베스의 손을 잡아 마차에 오르는 걸 도와준 뒤, 돌아서서 손가락을 잠깐 펼치는 장면이 있습니다. 예의상 내민 손이었다면 이미 끝났을 일인데, 카메라는 굳이 그다음을 보여줘요. 본인도 미처 정리하지 못한 마음을 손이 먼저 들켜버린 것 같아서, 저는 이 짧은 컷을 볼 때마다 다아시의 긴 고백보다 먼저 설렙니다.',
        ],
      },
      {
        work: mood,
        heading: '스쳐 지나가기에 너무 좁은 계단',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/843' },
        quote: { lines: ['“It doesn\'t matter who moved first.”'], translation: '누가 먼저 시작했는지는 중요하지 않아요.' },
        paragraphs: [
          '1960년대 홍콩. 이웃으로 만난 두 사람은 각자의 배우자에 관한 비밀을 알게 되면서 가까워집니다. 둘의 마음을 가장 잘 보여주는 장소로 저는 국숫집으로 이어지는 좁은 계단을 고르고 싶어요.',
          '한 사람이 내려가고, 다른 사람이 올라옵니다. 서로 지나갈 자리를 내어주는 짧은 순간에 같은 왈츠가 흐르죠. 처음엔 그냥 자주 마주치는 이웃처럼 보이는데, 그 장면이 반복되고 나면 다음번에는 누가 먼저 돌아볼지 기다리게 돼요. 두 사람이 얼마나 가까워졌는지 알고 싶다면, 대화보다 그 계단을 다시 보는 편이 좋겠습니다.',
        ],
      },
    ],
  },
  // 아래 다섯 편은 Figma 6. 발견(2834:40234)의 아티클 상세 2~6번 시안 문구 그대로다 (PD 이슈 #111, 12/11).
  // 첫 아티클을 맨 앞에 두어 홈·발견 캐러셀이 시안처럼 〈좋아한다는…〉을 가운데, 〈하루를…〉·〈빗소리가…〉를 양옆에 둔다.
  {
    slug: 'films-for-a-rainy-day',
    title: '빗소리가 배경음이 되는 영화들',
    lines: ['빗소리가', '배경음이 되는 영화들'],
    summary: '대사보다 소리로 감정을 끌고 가서, 빗소리와 겹쳐도 몰입이 깨지지 않아요',
    intro:
      '창문을 두드리는 빗방울, 젖은 나뭇잎, 물이 차오르는 골목.\n비가 내리는 소리만으로도 장면의 온도가 달라지는 영화가 있어요.\n오늘은 비가 세 편의 영화에서 전혀 다른 감정을 만들어 내는 순간을 모았습니다.',
    closing: [
      '오늘 빗소리에 마음을 맡기고 싶다면 〈언어의 정원〉\n소중한 사람을 떠올리고 싶은 날엔 〈지금, 만나러 갑니다〉\n비가 전혀 다른 의미로 다가오는 영화가 궁금하다면 〈기생충〉을 추천해요.\n창밖에도 비가 내린다면, 오늘만큼은 영화의 소리를 조금 더 크게 들어보세요.',
    ],
    cover: homeArtwork + 'next.webp',
    banner: discoverArtwork + 'a2-banner.webp',
    thumbnail: discoverArtwork + 'article-rain2.webp',
    position: 'center',
    author: '김성화',
    published: '2026-12-04',
    views: 980,
    tags: ['비 오는 날', '영화', '잔잔한'],
    sections: [
      {
        work: { title: '언어의 정원', year: 2013, still: 'garden-still.webp', stillFrame: fullStill, poster: 'garden-poster.webp' },
        heading: '비가 오면 만나요',
        credit: { prefix: '스틸컷 출처', label: 'TMDB', href: 'https://www.themoviedb.org/movie/198375' },
        quote: { lines: ['비가 내려야 시작되는 만남,', '비가 그치면 끝나는 약속.'], translation: "Editor's note · 빗소리가 두 사람의 시간을 이어주는 순간", lang: 'ko' },
        paragraphs: [
          '구두 디자이너를 꿈꾸는 고등학생 타카오는 비 오는 아침이면 학교 대신 공원의 정자로 향합니다. 그곳에서 만난 유키노와는 이름도, 서로의 사정도 모른 채 비 오는 날마다 조금씩 가까워져요.',
          '이 영화에서는 빗방울이 물웅덩이에 떨어지고, 나뭇잎을 스치는 소리까지 귀에 들어옵니다. 평소라면 빨리 그쳤으면 싶을 비인데, 두 사람이 함께 있는 장면을 보고 있으면 오늘만큼은 조금 더 오래 내렸으면 좋겠다는 생각이 들어요.',
        ],
      },
      {
        work: { title: '지금, 만나러 갑니다', year: 2004, still: 'bemyself-still.webp', stillFrame: fullStill, poster: 'bemyself-poster.webp' },
        heading: '기다리던 장마',
        credit: { prefix: '스틸컷 출처', label: 'TMDB', href: 'https://www.themoviedb.org/search?query=Be%20with%20You' },
        quote: { lines: ['누군가에게 장마는 기다려 온 계절이다.'], translation: "Editor's note · 비와 함께 돌아온 소중한 일상", lang: 'ko' },
        paragraphs: [
          '아내 미오를 떠나보낸 타쿠미와 아들 유우지. 비의 계절에 돌아오겠다는 약속처럼, 장마가 시작되자 기억을 잃은 미오가 두 사람 앞에 나타납니다. 세 식구는 다시 함께하는 일상을 쌓아 가요.',
          '보통 장마라고 하면 축축한 옷과 불편한 출근길이 먼저 떠오르죠. 그런데 이 영화에서는 비가 그치는 게 오히려 아쉬워집니다. 우산을 나란히 쓰고 걷는 평범한 순간들이, 비의 계절이 끝나지 않았으면 하는 마음으로 이어져요.',
        ],
      },
      {
        work: { title: '기생충', year: 2019, still: 'parasite-still.webp', stillFrame: fullStill, poster: 'parasite-poster.webp' },
        heading: '같은 비, 다른 밤',
        credit: { prefix: '스틸컷 출처', label: 'TMDB', href: 'https://www.themoviedb.org/movie/496243' },
        quote: { lines: ['같은 빗소리가 누군가에게는 재난이다.'], translation: "Editor's note · 창문 하나를 사이에 두고 달라지는 비", lang: 'ko' },
        paragraphs: [
          '반지하에 사는 기택의 가족은 부유한 박 사장 가족의 집에서 하나둘 일을 시작합니다. 그러던 어느 날 밤, 도시 전체에 폭우가 쏟아지면서 두 가족의 일상이 전혀 다른 방향으로 흘러가요.',
          '커다란 통유리 너머로 바라보는 비와 계단을 타고 반지하로 밀려드는 빗물. 같은 도시에서 내린 같은 비인데도 그 소리가 다르게 느껴집니다. 창밖 빗소리가 마음을 편하게 해 준다는 말이 모두에게 해당하지는 않는다는 걸, 이 영화는 보여줘요.',
        ],
      },
    ],
  },
  {
    slug: 'nobody-is-normal',
    title: '정상인이 한 명도 없습니다',
    lines: ['정상인이', '한 명도 없습니다'],
    summary: '하나같이 범상치 않은 등장인물들. 대체 어디까지 엉뚱해질 수 있는지 지켜보세요',
    intro:
      '범인을 잡으랬더니 치킨을 튀기고, 복권 한 장에 남북이 협상하고, 지구를 구하랬더니 게임에 진심인 사람들.\n이 정도면 누가 정상인지 따지는 쪽이 손해예요.\n엉뚱한 사람들의 진지함이 웃음으로 바뀌는 세 편을 골랐습니다.',
    closing: [
      '아무 생각 없이 실컷 웃고 싶다면 〈극한직업〉\n황당한 설정에 푹 빠지고 싶다면 〈육사오〉\n예측 불가능한 티키타카가 필요하다면 〈뿅뿅 지구오락실〉을 추천해요.\n오늘은 굳이 정상적으로 흘러가는 이야기를 찾지 않아도 좋겠습니다.',
    ],
    cover: discoverArtwork + 'a3-banner.webp',
    banner: discoverArtwork + 'a3-banner.webp',
    thumbnail: discoverArtwork + 'article-nobody-normal.webp',
    position: 'center',
    author: '김성화',
    published: '2026-12-04',
    views: 860,
    tags: ['웃고 싶은 날', '영화·예능', '코미디'],
    sections: [
      {
        work: { title: '극한직업', year: 2019, still: 'extreme-still.webp', stillFrame: fullStill, poster: 'extreme-poster.webp' },
        heading: '수사보다 치킨이 먼저',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/search?query=Extreme%20Job' },
        quote: { lines: ['범인은 놓쳐도 손님은 놓칠 수 없다.'], translation: "Editor's note · 본업과 부업이 뒤바뀐 순간", lang: 'ko' },
        paragraphs: [
          '실적이 바닥인 마약반 형사들이 범죄 조직을 감시하기 위해 치킨집을 인수합니다. 그런데 잠복 수사를 하려고 만든 가게가 뜻밖의 맛집으로 소문나면서, 형사들은 범인보다 밀려드는 주문을 상대하느라 바빠져요.',
          '웃긴 건 이들이 치킨집 운영에도 꽤 진심이라는 점입니다. 수사와 장사 사이에서 우왕좌왕하는 다섯 사람을 보고 있으면, 대체 어느 쪽이 본업인지 헷갈려요. 이렇게까지 열심히 하는데 어딘가 잘못됐다는 게 이 영화의 매력입니다.',
        ],
      },
      {
        work: { title: '육사오', year: 2022, still: '654-still.webp', stillFrame: fullStill, poster: '654-poster.webp' },
        heading: '당첨금 앞에 하나 된 남북',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/search?query=6%2F45' },
        quote: { lines: ['복권 한 장이 국경을 넘으면 생기는 일.'], translation: "Editor's note · 세상에서 가장 절실한 협상", lang: 'ko' },
        paragraphs: [
          '남한 군인 천우가 주운 1등 당첨 복권이 바람을 타고 군사분계선을 넘어갑니다. 복권을 발견한 북한 군인 용호와 천우는 각자 혼자서는 당첨금을 받을 수 없는 상황에 놓이고, 결국 남몰래 협상을 시작해요.',
          '국경을 사이에 두고 대치하던 사람들이 복권 앞에서는 누구보다 현실적인 고민을 합니다. 서로를 경계하면서도 돈 앞에서는 한없이 솔직해지는 모습이 웃음 포인트예요. 협상이 이렇게 치열한데 이유가 복권이라는 사실을 잊지 마세요.',
        ],
      },
      {
        work: {
          title: '뿅뿅 지구오락실',
          year: 2022,
          kind: '예능',
          still: 'earth-arcade-still.webp',
          stillFrame: fullStill,
          poster: 'earth-arcade-poster.webp',
        },
        heading: '제작진도 당황',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/search?query=Earth%20Arcade' },
        quote: { lines: ['게임은 시작됐고, 통제는 끝났다.'], translation: "Editor's note · 제작진의 계획대로 되지 않는 재미", lang: 'ko' },
        paragraphs: [
          '달나라에서 도망친 토끼 토롱이를 잡기 위해 네 명의 용사가 모입니다. 태국을 무대로 펼쳐지는 각종 게임과 미션이 중심인데, 정작 미션만큼이나 멤버들의 예측 불가능한 반응이 재미있어요.',
          '정답을 맞히는 것보다 오답을 외치는 순간이 더 기다려지는 예능입니다. 음악이 나오면 춤부터 추고, 제작진의 말을 순순히 듣는 법도 없죠. 네 사람이 만들어 내는 엉뚱한 호흡 덕분에 평범한 게임 하나도 예상 밖의 방향으로 흘러갑니다.',
        ],
      },
    ],
  },
  {
    slug: 'mysteries-that-pay-off',
    title: '떡밥을 끝까지 회수하는 미스터리',
    lines: ['떡밥을 끝까지', '회수하는 미스터리'],
    summary: '무심코 넘긴 대사 한 줄까지 단서가 되는, 결말을 알고 나면 첫 장면을 다시 보고 싶은 작품들을 모았어요',
    intro:
      '무심코 지나친 사진 한 장, 마술사의 손짓, 어딘가 어색한 대화.\n처음에는 대수롭지 않았던 장면이 결말을 보고 나면 다르게 보이는 영화가 있어요.\n엔딩 크레딧이 올라가자마자 첫 장면으로 돌아가고 싶은 세 편을 골랐습니다.',
    closing: [
      '시간의 순서를 맞추는 재미를 원한다면 〈메멘토〉\n정교한 속임수에 제대로 당하고 싶다면 〈프레스티지〉\n서늘한 분위기 속에서 단서를 찾고 싶다면 〈셔터 아일랜드〉를 추천해요.\n세 편 모두 검색은 영화가 끝난 다음에. 스포일러 없이 보는 편이 훨씬 재미있습니다.',
    ],
    cover: discoverArtwork + 'a4-banner.webp',
    banner: discoverArtwork + 'a4-banner.webp',
    thumbnail: discoverArtwork + 'article-mystery.webp',
    position: 'center',
    author: '김성화',
    published: '2026-12-04',
    views: 720,
    tags: ['몰입하고 싶을 때', '영화·드라마', '미스터리'],
    sections: [
      {
        work: { title: '메멘토', year: 2000, still: 'memento-still.webp', stillFrame: fullStill, poster: 'memento-poster.webp' },
        heading: '기억보다 중요한 기록',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/77' },
        quote: { lines: ['분명 방금 본 장면인데,', '다시 생각하면 전혀 다른 이야기다.'], translation: "Editor's note · 시간을 거꾸로 맞추는 퍼즐", lang: 'ko' },
        paragraphs: [
          '새로운 기억을 오래 간직하지 못하는 레너드는 아내를 죽인 범인을 찾기 위해 폴라로이드 사진과 메모, 몸에 새긴 문신에 의지합니다. 관객도 그와 함께 불완전한 정보를 모으며 사건을 추적하게 돼요.',
          '시간을 거꾸로 따라가는 컬러 장면 덕분에 결과를 먼저 보고 원인을 나중에 알게 됩니다. 처음에는 그저 설명처럼 보였던 메모 한 줄이 다음 장면에서 다른 의미를 갖죠. 퍼즐을 맞추는 재미도 있지만, 내가 믿었던 단서까지 의심하게 되는 순간이 특히 인상적이에요.',
        ],
      },
      {
        work: { title: '프레스티지', year: 2006, still: 'prestige-still.webp', stillFrame: fullStill, poster: 'prestige-poster.webp' },
        heading: '눈앞에서 속는 기분',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/1124' },
        quote: { lines: ['비밀을 알고 싶다면 무대 밖도 살펴보세요.'], translation: "Editor's note · 관객까지 속이는 마술", lang: 'ko' },
        paragraphs: [
          '19세기 말 런던, 두 마술사 앤지어와 보든은 서로를 뛰어넘기 위해 경쟁합니다. 상대의 마술을 알아내려는 집착은 무대 밖의 삶까지 흔들어 놓고, 두 사람의 일기와 기억이 번갈아 펼쳐져요.',
          '마술을 볼 때 우리는 자연스럽게 가장 화려한 곳에 시선을 빼앗깁니다. 이 영화도 마찬가지예요. 정작 중요한 것은 무대 한편이나 일상적인 대화 속에 숨어 있죠. 결말을 안 뒤 다시 보면 감독이 처음부터 얼마나 많은 힌트를 보여줬는지 새삼 놀라게 됩니다.',
        ],
      },
      {
        work: { title: '셔터 아일랜드', year: 2010, still: 'shutter-still.webp', stillFrame: fullStill, poster: 'shutter-poster.webp' },
        heading: '어딘가 이상한 섬',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/11324' },
        quote: { lines: ['수상한 건 사건일까, 사건을 바라보는 시선일까.'], translation: "Editor's note · 익숙한 장면을 낯설게 만드는 결말", lang: 'ko' },
        paragraphs: [
          '1954년, 연방 보안관 테디는 동료와 함께 외딴섬의 정신병원에서 사라진 환자를 조사합니다. 폭풍우가 섬을 덮치고 병원 사람들의 설명도 석연치 않자, 단순한 실종 사건은 점점 복잡해져요.',
          '이 영화는 대화 사이의 침묵과 인물들의 표정만으로도 묘한 위화감을 만들어 냅니다. 무엇이 이상한지 정확히 설명하기는 어렵지만 계속 신경이 쓰이죠. 결말을 보고 난 뒤에는 처음 섬에 도착했던 순간부터 다시 살펴보고 싶어질 거예요.',
        ],
      },
    ],
  },
  {
    slug: 'films-about-missed-timing',
    title: '늘 엇갈리는 타이밍에만 사랑하는 영화들',
    lines: ['늘 엇갈리는 타이밍에만', '사랑하는 영화들'],
    summary: '서로를 향한 마음은 같지만, 좀처럼 맞지 않는 타이밍. 사랑에도 때가 있다는 걸 보여주는 영화들이에요',
    intro:
      '마음은 분명 서로를 향하고 있는데, 늘 한발 늦게 엇갈리는 사람들이 있어요.\n다시 만났을 때는 이미 누군가의 마음이 변해 있고, 함께하고 싶을 때는 서로 다른 곳을 바라보기도 하죠.\n사랑하고 싶은 순간과 사랑할 수 있는 순간이 어긋나는 세 편의 영화를 골랐습니다.\n어쩌면 사랑은 마음만으로 완성되는 게 아니라, 서로에게 맞는 타이밍을 만나는 일이기도 하니까요.',
    closing: [
      '도시의 우연한 만남과 엇갈리는 마음이 궁금하다면 〈중경삼림〉을,\n밤의 홍콩을 떠도는 외로운 사람들의 이야기가 끌린다면 〈타락천사〉를,\n사랑받고 싶지만 끝내 머물지 못하는 남자와 엇갈린 사랑이 궁금하다면 〈아비정전〉을 추천해요.\n세 편을 보고 나면 문득 이런 질문이 남을 거예요.\n우리는 누군가를 사랑하는 순간보다, 그 사람을 잃어 가는 순간을 더 오래 기억하는 걸까요?',
    ],
    // 에디터 카드는 Figma 5002:19624 썸네일과 같은 자리로 미리 잘라 둔 그림
    cover: homeArtwork + 'crossed-timing-card.webp',
    banner: discoverArtwork + 'a5-banner.webp',
    thumbnail: discoverArtwork + 'article-timing.webp',
    position: 'center',
    author: '김성화',
    published: '2026-12-04',
    views: 640,
    tags: ['혼자 보는 밤', '영화', '로맨스'],
    related: [
      { title: '중경삼림', year: 1994, poster: 'chungking-poster.webp' },
      { title: '타락천사', year: 1995, poster: 'fallen-angels-poster.webp' },
      { title: '해피 투게더', year: 1997, poster: 'happy-together-poster.webp' },
    ],
    sections: [
      {
        work: { title: '중경삼림', year: 1994, still: 'chungking-still.webp', stillFrame: fullStill, poster: 'chungking-poster.webp' },
        heading: '스쳐 지나가는 사랑',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/11104' },
        quote: { lines: ['Maybe we were in love, just never at the same time.'], translation: '어쩌면 우리는 사랑했지만, 단 한 번도 같은 순간을 살지 못했던 걸까.' },
        paragraphs: [
          '이별을 겪은 두 경찰은 각자의 방식으로 지나간 사랑을 붙잡으려 합니다. 한 사람은 유통기한이 적힌 파인애플 통조림을 모으고, 다른 한 사람은 매일 같은 가게에서 낯선 위로를 건네받죠. 우연히 스쳐 간 사람과 사물에 마음을 기대는 모습은 도시의 밤을 조금 다르게 보이게 합니다. 빠른 팝 음악과 경쾌한 화면 아래에는 잊히지 않는 감정이 오래 머물러요. 사랑이 끝난 뒤에도 일상은 계속되고, 그 안에서 새로운 만남이 시작될 수 있다는 여운을 남깁니다.',
        ],
      },
      {
        work: { title: '타락천사', year: 1995, still: 'fallen-angels-still.webp', stillFrame: fullStill, poster: 'fallen-angels-poster.webp' },
        heading: '가까이 있어도 닿지 못하는 사랑',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/11220' },
        quote: { lines: ['In a city that never sleeps, lonely souls keep passing each other by.'], translation: '잠들지 않는 도시에서, 외로운 사람들은 서로를 스쳐 지나간다.' },
        paragraphs: [
          '말수가 적은 킬러와 그의 파트너, 그리고 타인과 쉽게 가까워지지 못하는 청년. 서로 다른 궤도로 살아가는 인물들은 밤의 홍콩에서 우연히 교차합니다. 누군가는 일을 대신 처리하고, 누군가는 텅 빈 가게에 머물며 타인의 흔적을 좇죠. 네온사인이 번지는 거리와 텅 빈 패스트푸드점, 흔들리는 카메라는 인물들의 불안정한 마음을 그대로 닮았습니다. 빠르게 스쳐 가는 도시의 풍경 속에서 누구도 쉽게 연결되지 못하는 순간들이 쌓이고, 그 고독이 묘하게 오래 기억에 남습니다.',
        ],
      },
      {
        work: { title: '아비정전', year: 1990, still: 'wild-days-still.webp', stillFrame: fullStill },
        heading: '사랑하는 법을 몰라 끝내 머물지 못하는 사랑',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/search?query=Days%20of%20Being%20Wild' },
        quote: { lines: ["I won't know which I love most till the end of my life."], translation: '내 인생이 끝날 때까지, 내가 누구를 가장 사랑하는지 알 수 없을 거야.' },
        paragraphs: [
          '누군가를 사랑하면서도 한곳에 머물지 못하는 남자 요디. 그는 자신을 사랑하는 사람에게 쉽게 마음을 내주지 못하고, 새로운 만남을 찾아 끊임없이 떠돕니다. 그를 사랑하는 수리진과 루루는 각자의 방식으로 마음을 건네지만, 요디의 시선은 언제나 다른 곳을 향해 있죠. 누군가는 붙잡으려 하고, 누군가는 떠나려 하는 사이 사랑은 끝내 같은 방향을 바라보지 못합니다. 나른한 홍콩의 풍경과 느릿하게 흐르는 시간, 인물들의 공허한 표정은 사랑받고 싶지만 누구에게도 온전히 머물지 못하는 마음을 담아냅니다. 결국 이 영화는 사랑이 부족해서가 아니라, 서로 다른 마음과 타이밍 때문에 엇갈리는 관계에 대해 이야기합니다.',
        ],
      },
    ],
  },
  {
    slug: 'films-that-make-today-precious',
    title: '하루를 소중하게 떠올리게 되는 영화',
    // PD 리뷰(#129, 12/13): 시안(6650:57216)처럼 ‘하루를 소중하게 / 떠올리게 되는 영화’로 나눈다
    lines: ['하루를 소중하게', '떠올리게 되는 영화'],
    summary: '우연히 만난 두 사람이 서로를 지켜주기까지, 그 마음의 변화가 오래 남는 영화예요',
    intro:
      '하루의 끝에서 문득 생각나는 장면들이 있습니다.\n함께 웃었던 순간, 무심코 건넸던 말 한마디, 그때는 미처 소중한 줄 몰랐던 평범한 하루까지.\n이번 컬렉션에는 사랑과 기억, 지나간 시간을 통해 오늘의 소중함을 돌아보게 하는 영화들입니다.',
    closing: [
      '어떤 기억은 지우려 해도 오래 남고, 어떤 만남은 짧았기에 더욱 소중해집니다. 때로는 지나간 시간을 다시 떠올리는 일만으로도 지금 곁에 있는 사람과 오늘의 의미를 새롭게 발견할 수 있죠.\n\n오늘 하루에도 언젠가 다시 꺼내 보고 싶은 순간이 있었을까요? 어쩌면 우리가 기억해야 할 가장 평범하고 특별한 하루일지도 모릅니다.',
    ],
    // PD 리뷰(#129, 12/13): 캐러셀 썸네일은 Figma 6650:57216처럼 장면 전체가 보이는 그림으로(배너를 잘라 쓰면 너무 확대돼 보였다)
    cover: discoverArtwork + 'a6-cover.webp',
    banner: discoverArtwork + 'a6-banner.webp',
    thumbnail: discoverArtwork + 'article-precious-day.webp',
    position: 'center',
    author: '김성화',
    published: '2026-12-04',
    views: 520,
    tags: ['지친 하루 끝에', '영화', '여운이 남는'],
    sections: [
      {
        work: { title: '이터널 선샤인', year: 2004, still: 'eternal-still.webp', stillFrame: fullStill, poster: 'eternal-poster.webp' },
        heading: '지우고 싶었던 기억 속에 남아 있는 것들',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/movie/38' },
        quote: { lines: ['“Meet me in Montauk.”'], translation: '몬턱에서 만나.' },
        paragraphs: [
          '헤어진 연인의 기억을 지우기로 한 조엘과 클레멘타인. 두 사람은 서로를 잊어가는 과정에서 함께했던 순간들을 다시 마주합니다. 사소한 장난과 어색한 침묵, 별것 아니었던 평범한 하루들이 사라지려 할수록 더욱 선명해지죠.',
          '행복했던 순간뿐 아니라 아팠던 기억까지도 한 사람을 사랑했던 시간의 일부라는 사실을 일깨워 줍니다.',
        ],
      },
      {
        work: { title: '라 벨 에포크', year: 2019, still: 'belle-epoque-still.webp', stillFrame: fullStill, poster: 'belle-epoque-poster.webp' },
        heading: '다시 돌아가고 싶은 하루가 있다면',
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/search?query=La%20Belle%20Epoque' },
        quote: { lines: ["“Ce jour-là, j'ai rencontré une personne que j'aimais beaucoup.”"], translation: '그날, 나는 무척 사랑했던 한 사람을 만났어요.', lang: 'fr' },
        paragraphs: [
          '삶에 지쳐버린 한 남자는 과거의 어느 순간을 현실처럼 다시 경험할 수 있는 특별한 기회를 얻습니다. 그가 선택한 시간은 아내와 처음 만났던 날입니다.',
          '그날의 설렘을 다시 마주하면서 그는 잊고 지냈던 감정과 지금 곁에 있는 사람의 의미를 되돌아봅니다. 지나간 날을 그리워하는 일이 꼭 과거에 머무르는 것만은 아니라는 걸 보여줍니다.',
        ],
      },
      {
        work: { title: '나는 내일, 어제의 너와 만난다', year: 2016, still: 'tomorrow-still.webp', stillFrame: fullStill, poster: 'tomorrow-poster.webp' },
        heading: '함께한 시간이 더 소중해지는 이유',
        headingBreak: true,
        credit: { label: 'TMDB', href: 'https://www.themoviedb.org/search?query=My%20Tomorrow%2C%20Your%20Yesterday' },
        quote: { lines: ['あなたにとっての未来は、私にとっての過去。'], translation: '당신에게 있어서의 미래는, 나에게 있어서의 과거', lang: 'ja' },
        paragraphs: [
          '우연히 만난 두 사람이 사랑에 빠지지만, 두 사람에게 흐르는 시간은 같은 방향이 아닙니다. 함께하는 순간이 한 사람에게는 시작이지만, 다른 사람에게는 이별에 가까워지고 있죠.',
          '헤어지는 순간 건네는 “また明日ね！”라는 인사는 평범한 내일을 약속하는 말처럼 들리지만, 두 사람의 시간 속에서는 더욱 애틋하게 다가옵니다. 지금 곁에 있는 사람과 보내는 하루가 얼마나 소중한지 다시 생각하게 합니다.',
        ],
      },
    ],
  },
];

export const articlePath = (slug: string) => `/discover/articles/${slug}`;

/** PD 이슈 #111(12/10): 발견 › 에디터 아티클 모음(SHORTS-002) */
export const ARTICLES_PATH = '/discover/articles';
