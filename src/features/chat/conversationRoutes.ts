/** chat API·worker와 같은 배포 창에서 켠다. */
export const multiChatEnabled = () => import.meta.env.VITE_CHAT_MULTI_CONVERSATIONS === 'true';

export const CONVERSATION_ENTRY = '/chat/conversations';
export const NEW_CONVERSATION = `${CONVERSATION_ENTRY}/new`;
export const conversationPath = (id: string) => `${CONVERSATION_ENTRY}/${encodeURIComponent(id)}`;
