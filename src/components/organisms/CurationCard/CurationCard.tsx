import { Icon } from '@/components/atoms/Icon';
import { Tag } from '@/components/atoms/Tag';
import { TextLink } from '@/components/atoms/TextLink';
import styles from './CurationCard.module.css';

export interface CurationCardProps {
  tags: string[];
  title: string;
  comment: string;
  byline: string;
  href?: string;
  linkLabel?: string;
}

export function CurationCard({ tags, title, comment, byline, href, linkLabel = '자세히 보기' }: CurationCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.tags}>
        {tags.map((tag) => (
          <Tag key={tag}>{tag}</Tag>
        ))}
      </div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.comment}>{comment}</p>
      <footer className={styles.footer}>
        <span className={styles.byline}>{byline}</span>
        {href && (
          <span className={styles.link}>
            <TextLink href={href}>{linkLabel}</TextLink>
            <Icon name="chevron-right" size="s" />
          </span>
        )}
      </footer>
    </article>
  );
}
