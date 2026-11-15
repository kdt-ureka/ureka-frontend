import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './ReviewCard.module.css';

export interface ReviewCardProps {
  author: string;
  score: string;
  date: string;
  body: string;
  likes: number;
  layout?: 'card' | 'list';
}

/** Figma의 Review Card (7:3316) · Layout = Card / List */
export function ReviewCard({ author, score, date, body, likes, layout = 'card' }: ReviewCardProps) {
  return (
    <article className={cx(styles.review, styles[layout])}>
      <header className={styles.meta}>
        <span className={styles.author}>{author}</span>
        {/* TODO(icon): star (채운 별). icons.ts에 없어 star-outline으로 대신한다 */}
        <Icon name="star-outline" size="s" className={styles.star} />
        <span className={styles.score}>{score}</span>
        <span className={styles.date}>{date}</span>
      </header>
      <p className={styles.body}>{body}</p>
      <footer className={styles.footer}>
        <Icon name="heart" size="s" />
        <span className={styles.likes}>{likes}</span>
      </footer>
    </article>
  );
}
