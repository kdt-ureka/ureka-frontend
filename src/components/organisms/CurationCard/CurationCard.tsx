import { Icon } from '@/components/atoms/Icon';
import { Tag } from '@/components/atoms/Tag';
import { TextLink } from '@/components/atoms/TextLink';
import { cx } from '@/lib/cx';
import styles from './CurationCard.module.css';

export interface CurationCardProps {
  tags: string[];
  title: string;
  comment: string;
  byline: string;
  /** 있으면 카드 전체가 이 주소로 이동한다 */
  href?: string;
  /** 예: 8편 보기 */
  linkLabel?: string;
  /** Figma State=Hover 모양을 고정해서 보여준다 (스토리·키보드 선택 표시용) */
  highlighted?: boolean;
}

/** Figma의 Curation Card (7:3417) · State = Default / Hover */
export function CurationCard({ tags, title, comment, byline, href, linkLabel = '자세히 보기', highlighted = false }: CurationCardProps) {
  return (
    <article className={cx(styles.card, href && styles.linked, highlighted && styles.highlighted)}>
      {tags.length > 0 && (
        <div className={styles.tags}>
          {tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>
      )}
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.comment}>{comment}</p>
      <footer className={styles.footer}>
        <span className={styles.byline}>{byline}</span>
        {href && (
          <span className={styles.link}>
            <TextLink tone="brand" href={href} className={styles.stretched}>
              {linkLabel}
            </TextLink>
            <Icon name="chevron-right" size="s" />
          </span>
        )}
      </footer>
    </article>
  );
}
