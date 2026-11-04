import styles from './ChatBubble.module.css';

export interface ChatBubbleProps {
  text: string;
}

/** HIFI의 사용자 말풍선. 디자인시스템 페이지에는 없고 화면 프레임에만 있다 */
export function ChatBubble({ text }: ChatBubbleProps) {
  return <p className={styles.bubble}>{text}</p>;
}
