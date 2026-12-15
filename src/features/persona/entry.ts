import { CONVERSATION_ENTRY, NEW_CONVERSATION, multiChatEnabled } from '@/features/chat/conversationRoutes';
import type { PersonaList } from '@/app/api/contract';

/**
 * AI 추천 진입 주소. 홈·사이드바·검색·채팅 오류 화면이 모두 여기로 보낸다.
 * 선택 화면은 없고, 여기서 회원 여부와 커스텀 페르소나 유무로 바로 갈 곳을 정한다(이슈 #54).
 */
export const RECOMMEND_ENTRY_PATH = '/persona';

export const PERSONA_SETUP_START_PATH = '/persona/setup/ott';

/** 회원의 갈 곳. 커스텀이 있으면 그 채팅, 없으면 만들기. 시스템 페르소나는 1차 범위에서 빠져 보지 않는다 */
export function memberRecommendTarget(personas: PersonaList, recommendationPrompt?: unknown) {
  const custom = personas.customPersona;
  if (!custom) return PERSONA_SETUP_START_PATH;
  if (!multiChatEnabled()) return `/chat/${encodeURIComponent(custom.personaId)}`;
  return typeof recommendationPrompt === 'string' && recommendationPrompt.trim() ? NEW_CONVERSATION : CONVERSATION_ENTRY;
}
