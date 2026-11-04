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

export function ReviewCard({ author, score, date, body, likes, layout = 'card' }: ReviewCardProps) {
  return (
    <article className={cx(styles.review, styles[layout])}>
      <header className={styles.meta}>
        <span>{author}</span>
        <Icon name="star-outline" size="s" className={styles.star} />
        <span>{score}</span>
        <span className={styles.date}>{date}</span>
      </header>
      <p className={styles.body}>{body}</p>
      <footer className={styles.footer}>
        <Icon name="heart" size="s" />
        <span>{likes}</span>
      </footer>
    </article>
  );
}
