export const discoverArtwork = '/assets/figma/discover/';
const homeArtwork = '/assets/figma/home/editor/';

export interface EditorialWork {
  title: string;
  year: number;
  still: string;
  poster: string;
}

export interface EditorialSection {
  work: EditorialWork;
  heading: string;
  paragraphs: string[];
}

export interface EditorialArticle {
  slug: string;
  title: string;
  lines: [string, string];
  summary: string;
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

const bigFish: EditorialWork = { title: '빅 피쉬', year: 2003, still: 'fish-still.webp', poster: 'fish-poster.webp' };
const pride: EditorialWork = { title: '오만과 편견', year: 2005, still: 'pride-still.webp', poster: 'pride-poster.webp' };
const mood: EditorialWork = { title: '화양연화', year: 2000, still: 'mood-still.webp', poster: 'mood-poster.webp' };

// 운영진 포스팅, 조회수 및 태그 API가 생길 때까지 쓰는 화면용 데이터다.
export const featuredArticles: EditorialArticle[] = [
  {
    slug: 'films-that-stay-with-you',
    title: '좋아한다는 말보다 오래 남는 영화들',
    lines: ['좋아한다는', '말보다 오래 남는 영화들'],
    summary:
      '수선화로 가득한 마당, 마차 옆에서 잠깐 맞닿은 손, 국수를 사러 내려가는 계단. 사랑을 떠올리면 대사보다 먼저 생각나는 장면들이 있어요.',
    cover: homeArtwork + 'lasting.webp',
    banner: discoverArtwork + 'lasting-banner.webp',
    thumbnail: discoverArtwork + 'article-memory.webp',
    position: 'center 6%',
    author: '유레카 에디터',
    published: '2026-12-03',
    views: 1240,
    tags: ['사랑', '영화', '오래 남는 장면'],
    sections: [
      {
        work: bigFish,
        heading: '온 마당이 노랗게 물든 날',
        paragraphs: [
          '에드워드는 현실보다 큰 이야기로 자기 삶을 들려주곤 합니다. 산드라의 집 앞을 수선화로 채운 장면을 보면, 그 과장이 무슨 마음에서 나왔는지 알 것 같아요.',
          '한 송이만 기억해도 마음이 전해질 텐데, 팀 버튼은 그 마음을 마당 하나만큼 키웠죠. 창밖을 내다보는 산드라의 표정이 오래 남습니다.',
        ],
      },
      {
        work: pride,
        heading: '손을 놓고 난 다음',
        paragraphs: [
          '엘리자베스와 다아시는 서로의 마음을 읽는 데 서툽니다. 마차에 오르는 엘리자베스의 손을 잡아 준 다아시는 돌아서서 잠깐 손가락을 펼칩니다.',
          '예의상 내민 손이었다면 이미 끝났을 일인데, 카메라는 굳이 그다음을 보여줘요. 긴 고백보다 먼저 마음을 알아채게 하는 장면입니다.',
        ],
      },
      {
        work: mood,
        heading: '스쳐 지나가기에 너무 좁은 계단',
        paragraphs: [
          '1960년대 홍콩, 이웃으로 만난 두 사람은 국숫집으로 이어지는 좁은 계단에서 스쳐 지나갑니다.',
          '서로 지나갈 자리를 내어주는 짧은 순간마다 같은 왈츠가 흐릅니다. 그 장면이 반복되면 다음에는 누가 먼저 돌아볼지 기다리게 돼요.',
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
];

export const articlePath = (slug: string) => `/discover/articles/${slug}`;
