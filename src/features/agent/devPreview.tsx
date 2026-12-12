import { useEffect, useState } from 'react';
import type { RecommendationItem } from '@/app/api/contract';
import styles from './Agent.module.css';
import { declineAgent, dismissAgent, offerAgent, showAgentResult, type AgentKeyword, type AgentResult } from './agentStore';

/**
 * 개발 환경 전용(#131): 주소에 ?agent 를 붙이면 API 없이 에이전트 화면을 띄우고, 화면 왼쪽 아래 버튼으로 모든 상태를 바꿔 본다.
 * 값을 주면 그 상태로 시작한다: offer · guide · r3 · r2 · r1 · r0 · person · loading · error
 * 작품은 레포에 포스터가 있는 실제 작품으로 채운 예시다(서버 데이터가 아니다). 배포 빌드에는 들어가지 않는다
 */
const sample = (title: string, releaseYear: number, runtimeMinutes: number, poster: string, reason: string): RecommendationItem => ({
  content: {
    contentId: `preview-${poster}`,
    title,
    releaseYear,
    contentTypeId: '',
    genreIds: [],
    runtimeMinutes,
    description: '',
    posterUrl: `/assets/figma/discover/${poster}.webp`,
  },
  reason,
  watchProviders: [],
  externalRating: { source: 'TMDB', value: 4.3, maxValue: 5 },
});

const ITEMS = [
  sample('화양연화', 2000, 98, 'mood-poster', '말하지 못한 마음이 좁은 계단과 빗소리 속에 오래 남는 작품을 보고 싶을 때'),
  sample('빅 피쉬', 2003, 125, 'fish-poster', '아버지의 이야기를 따라가며 따뜻한 여운이 남는 드라마를 찾을 때'),
  sample('오만과 편견', 2005, 129, 'pride-poster', '오해가 풀려 가는 과정을 천천히 따라가는 로맨스 드라마가 끌릴 때'),
];
const GENRE: AgentKeyword = { type: 'GENRE', name: '드라마' };
const PERSON: AgentKeyword = { type: 'PERSON', name: '양조위' };
const done = (count: number): AgentResult => ({ status: 'done', conversationId: 'preview', items: ITEMS.slice(0, count) });

/** 미리보기의 ‘같이 골라보기’: 불러오는 중을 잠깐 보여 준 뒤 3편 결과를 띄운다 */
export function previewAccept(keyword: AgentKeyword) {
  showAgentResult(keyword, { status: 'loading' });
  setTimeout(() => showAgentResult(keyword, done(3)), 1200);
}

export function startAgentPreview(kind: string) {
  if (kind === 'offer') offerAgent({ offerId: 'preview', expiresAt: '2099-01-01T00:00:00Z', keyword: GENRE, preview: true });
  else if (kind === 'guide') declineAgent();
  else if (kind === 'r3') showAgentResult(GENRE, done(3));
  else if (kind === 'r2') showAgentResult(GENRE, done(2));
  else if (kind === 'r1') showAgentResult(GENRE, done(1));
  else if (kind === 'r0') showAgentResult(GENRE, { status: 'empty', conversationId: 'preview' });
  else if (kind === 'person') showAgentResult(PERSON, done(3));
  else if (kind === 'loading') showAgentResult(GENRE, { status: 'loading' });
  else if (kind === 'error') showAgentResult(GENRE, { status: 'error', conversationId: null });
}

const VIEWS = [
  ['offer', '말풍선'],
  ['guide', '발견 안내'],
  ['r3', '3편'],
  ['r2', '2편'],
  ['r1', '1편'],
  ['r0', '0편'],
  ['person', '인물'],
  ['loading', '불러오는 중'],
  ['error', '오류'],
] as const;

/** 미리보기 전환 버튼(개발 환경 전용). 누르면 그 상태를 바로 띄운다 */
export default function AgentPreviewPanel({ initial }: { initial: string }) {
  const [current, setCurrent] = useState(VIEWS.some(([kind]) => kind === initial) ? initial : 'offer');
  useEffect(() => {
    dismissAgent();
    startAgentPreview(current);
  }, [current]);
  return (
    <nav className={styles.previewPanel} aria-label="에이전트 미리보기(개발용)">
      <span className={styles.previewLabel}>에이전트 미리보기</span>
      {VIEWS.map(([kind, label]) => (
        <button key={kind} type="button" aria-pressed={current === kind} onClick={() => (current === kind ? startAgentPreview(kind) : setCurrent(kind))}>
          {label}
        </button>
      ))}
    </nav>
  );
}
