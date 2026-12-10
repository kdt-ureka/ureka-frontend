export const discoverArtwork = '/assets/figma/discover/';
const homeArtwork = '/assets/figma/home/editor/';

export interface EditorialWork {
  title: string;
  year: number;
  still: string;
  /** 본문 그림 칸(745×330) 안에서 그림이 놓이는 자리(px). Figma 시안의 자른 위치·크기 그대로 */
  stillFrame: { left: number; top: number; width: number; height: number };
  poster: string;
}

export interface EditorialSection {
  work: EditorialWork;
  heading: string;
  /** 스틸 출처. 그림 아래 '출처 : 이름'으로 붙는다 */
  credit?: { label: string; href: string };
  /** 작품 대사(Quattrocento)와 아래 번역. 에디터가 고른 경우에만 */
  quote?: { lines: string[]; translation: string };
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

// 운영진 포스팅, 조회수 및 태그 API가 생길 때까지 쓰는 화면용 데이터다.
export const featuredArticles: EditorialArticle[] = [
  {
    slug: 'films-that-stay-with-you',
    title: '좋아한다는 말보다 오래 남는 영화들',
    lines: ['좋아한다는', '말보다 오래 남는 영화들'],
    summary:
      '수선화로 가득한 마당, 마차 옆에서 잠깐 맞닿은 손, 국수를 사러 내려가는 계단. 사랑을 떠올리면 대사보다 먼저 생각나는 장면들이 있어요.',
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
    tags: ['사랑', '영화', '오래 남는 장면'],
    sections: [
      {
        work: bigFish,
        heading: '온 마당이 노랗게 물든 날',
        credit: {
          label: 'La Cinémathèque française',
          href: 'https://www.cinematheque.fr/film/90051.html',
        },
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
        credit: {
          label: 'CinemaBlend',
          href: 'https://www.cinemablend.com/movies/after-watching-2005-pride-and-prejudice-again-im-realizing-how-wrong-my-original-opinion-was',
        },
        quote: { lines: ['“You have bewitched me, body and soul.”'], translation: '당신은 내 몸과 영혼을 모두 사로잡았어요.' },
        paragraphs: [
          '엘리자베스는 무뚝뚝한 다아시를 오만하다고 여깁니다. 두 사람은 만날 때마다 서로를 곧잘 오해하고, 정작 마음이 움직인 순간에는 그걸 인정하는 데 서툴러요.',
          '다아시가 엘리자베스의 손을 잡아 마차에 오르는 걸 도와준 뒤, 돌아서서 손가락을 잠깐 펼치는 장면이 있습니다. 예의상 내민 손이었다면 이미 끝났을 일인데, 카메라는 굳이 그다음을 보여줘요. 본인도 미처 정리하지 못한 마음을 손이 먼저 들켜버린 것 같아서, 저는 이 짧은 컷을 볼 때마다 다아시의 긴 고백보다 먼저 설렙니다.',
        ],
      },
      {
        work: mood,
        heading: '스쳐 지나가기에 너무 좁은 계단',
        credit: {
          label: 'QueVer',
          href: 'https://www.quever.news/cine/cinco-peliculas-romance-slow-burn-que-te-mantendran-pendiente-el-deseado-encuentro-n1453971',
        },
        quote: { lines: ['“It doesn\'t matter who moved first.”'], translation: '누가 먼저 시작했는지는 중요하지 않아요.' },
        paragraphs: [
          '1960년대 홍콩. 이웃으로 만난 두 사람은 각자의 배우자에 관한 비밀을 알게 되면서 가까워집니다. 둘의 마음을 가장 잘 보여주는 장소로 저는 국숫집으로 이어지는 좁은 계단을 고르고 싶어요.',
          '한 사람이 내려가고, 다른 사람이 올라옵니다. 서로 지나갈 자리를 내어주는 짧은 순간에 같은 왈츠가 흐르죠. 처음엔 그냥 자주 마주치는 이웃처럼 보이는데, 그 장면이 반복되고 나면 다음번에는 누가 먼저 돌아볼지 기다리게 돼요. 두 사람이 얼마나 가까워졌는지 알고 싶다면, 대화보다 그 계단을 다시 보는 편이 좋겠습니다.',
        ],
      },
    ],
  },
  {
    slug: 'films-for-a-rainy-day',
    title: '빗소리가 배경음이 되는 영화들',
    lines: ['빗소리가', '배경음이 되는 영화들'],
    summary: '대사보다 소리로 감정을 끌고 가서, 창밖 빗소리와 겹쳐도 몰입이 깨지지 않는 영화들입니다.',
    cover: homeArtwork + 'next.webp',
    banner: discoverArtwork + 'article-rain.webp',
    thumbnail: discoverArtwork + 'article-rain.webp',
    position: 'center',
    author: '유레카 에디터',
    published: '2026-12-04',
    views: 980,
    tags: ['비 오는 날', '영화', '2시간 이내'],
    sections: [
      {
        work: mood,
        heading: '골목을 채우는 빗소리',
        paragraphs: ['비가 내리는 골목에서 배우들의 동선과 음악을 따라가 보세요. 설명하지 않은 감정이 짧은 침묵으로 전해집니다.'],
      },
      {
        work: pride,
        heading: '비를 피한 자리에서',
        paragraphs: [
          '빗속에서 마주한 두 사람이 처음으로 감정을 터뜨립니다. 쏟아지는 빗소리가 두 사람이 서 있는 공간을 더 가까이 느끼게 해요.',
        ],
      },
    ],
  },
  {
    slug: 'quiet-evening-films',
    title: '조용한 저녁에 어울리는 영화들',
    lines: ['조용한 저녁에', '어울리는 영화들'],
    summary: '하루가 끝날 무렵, 짧은 표정과 여운에 집중하고 싶을 때 고른 두 편입니다.',
    cover: homeArtwork + 'rain.webp',
    banner: discoverArtwork + 'article-quiet.webp',
    thumbnail: discoverArtwork + 'article-quiet.webp',
    position: 'center',
    author: '유레카 에디터',
    published: '2026-12-01',
    views: 760,
    tags: ['조용한 저녁', '영화', '여운'],
    sections: [
      {
        work: pride,
        heading: '말을 고르는 시간',
        paragraphs: ['서로를 이해해 가는 속도만큼 영화도 서두르지 않습니다. 인물들이 말을 멈추는 순간에도 표정은 계속 움직여요.'],
      },
      {
        work: bigFish,
        heading: '하루 끝에 듣는 이야기',
        paragraphs: ['아버지가 남긴 여러 이야기를 따라가다 보면 한 사람이 어떻게 기억되고 싶은지 생각하게 됩니다.'],
      },
    ],
  },
  {
    slug: 'films-about-missed-timing',
    title: '늘 엇갈리는 타이밍에만 사랑하는 영화들',
    lines: ['늘 엇갈리는 타이밍에만', '사랑하는 영화들'],
    summary: '타이밍이 어긋날 때 드러나는 마음을 담은 영화 두 편을 골랐어요.',
    // 에디터 카드는 Figma 5002:19624 썸네일과 같은 자리로 미리 잘라 둔 그림
    cover: homeArtwork + 'crossed-timing-card.webp',
    banner: homeArtwork + 'crossed-timing.webp',
    thumbnail: homeArtwork + 'crossed-timing.webp',
    position: 'center',
    author: '유레카 에디터',
    published: '2026-11-30',
    views: 640,
    tags: ['엇갈림', '영화', '로맨스'],
    sections: [
      {
        work: mood,
        heading: '서로 다른 시간에 도착한 마음',
        paragraphs: [
          '두 사람은 좁은 계단에서 자주 스쳐 지나가지만, 같은 마음을 말할 기회는 좀처럼 오지 않습니다. 반복되는 만남과 어긋나는 순간을 따라가 보세요.',
        ],
      },
      {
        work: pride,
        heading: '마음이 앞서고 말은 뒤따를 때',
        paragraphs: [
          '엘리자베스와 다아시는 서로에 대한 생각을 바꾸고도 곧장 마음을 전하지 못합니다. 말이 늦어질수록 서로를 돌아보는 짧은 순간이 또렷해집니다.',
        ],
      },
    ],
  },
];

export const articlePath = (slug: string) => `/discover/articles/${slug}`;

/** PD 이슈 #111(12/10): 발견 › 에디터 아티클 모음(SHORTS-002) */
export const ARTICLES_PATH = '/discover/articles';
