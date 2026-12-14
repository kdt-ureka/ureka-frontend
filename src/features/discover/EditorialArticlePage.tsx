import { useQueries } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { StateView } from '@/components/molecules/StateView';
import { editorialWorkQuery } from './api';
import { ARTICLES_PATH, articlePath, discoverArtwork, featuredArticles, type EditorialArticle, type EditorialRichText, type EditorialWork } from './editorial';
import styles from './EditorialArticlePage.module.css';

function workPath(work: Pick<EditorialWork, 'title'>, contentId?: string) {
  return contentId
    ? `/contents/${encodeURIComponent(contentId)}`
    : `/search/results?${new URLSearchParams({ q: work.title, type: 'content' })}`;
}

/**
 * Figma 관련 컨텐츠 제목: 한 줄이면 줄 높이 24 글자가 20 칸에 걸치고, 두 줄이면 칸이 48로 늘어난다.
 * CSS만으로는 두 경우를 함께 맞출 수 없어 줄 수를 재서 표시한다
 */
function RelatedTitleLink({ to, title }: { to: string; title: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [wrapped, setWrapped] = useState(false);
  useEffect(() => {
    const link = ref.current;
    if (!link || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setWrapped(link.getClientRects().length > 1 || link.offsetHeight > 30));
    observer.observe(link);
    return () => observer.disconnect();
  }, []);
  return (
    <Link ref={ref} to={to} data-wrapped={wrapped || undefined}>
      {title}
    </Link>
  );
}

function RichText({ parts }: { parts: EditorialRichText }) {
  return <>{parts.map((part, index) => (typeof part === 'string' ? part : <strong key={index}>{part.strong}</strong>))}</>;
}

function Article({ article }: { article: EditorialArticle }) {
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const works = useQueries({ queries: article.sections.map(({ work }) => editorialWorkQuery(work)) });
  // 관련 컨텐츠는 따로 정하지 않으면 본문 세 작품이다
  const relatedWorks = article.related ?? article.sections.map(({ work }) => work);
  const related = useQueries({ queries: relatedWorks.map((work) => editorialWorkQuery(work)) });
  return (
    <div className={styles.column}>
      <header className={styles.hero}>
        <img className={styles.heroImage} src={article.banner} alt="" />
        <div className={styles.heroScrim}>
          <span className={styles.badge} aria-hidden="true">
            <svg width="14" height="13" viewBox="0 0 14 13" fill="none">
              <path d="M8.777 6.789 14 0H6.865L2.13 6.431h2.986L0 13h7.116l4.619-6.211H8.777Z" fill="currentColor" />
            </svg>
          </span>
          <h1>{article.title}</h1>
          <p>
            <time dateTime={article.published}>{article.published.replaceAll('-', '.')}</time>{'  '}by {article.author}
          </p>
        </div>
      </header>
      <div className={styles.body}>
        <div className={styles.introBlock}>
          <p className={styles.intro}>{article.intro ?? article.summary}</p>
          <hr className={styles.introRule} />
        </div>
        <div className={styles.sections}>
          {article.sections.map(({ work, heading, headingBreak, credit, quote, paragraphs }, index) => {
            const contentId = works[index].data?.contentId;
            return (
              <section key={work.title} className={styles.section}>
                <div className={styles.media}>
                  <header className={styles.sectionHeader}>
                    <h2>
                      {String(index + 1).padStart(2, '0')}. {work.title} ({work.year}) {headingBreak && <br />}:{'\u00a0'} {heading}
                    </h2>
                    <Link to={workPath(work, contentId)} aria-label={`${work.title} ${contentId ? '작품 상세보기' : '작품 검색'}`}>
                      {contentId ? '작품 상세보기' : '작품 검색'}
                      <Icon name="link-external" size="s" />
                    </Link>
                  </header>
                  <figure className={styles.still}>
                    <div className={styles.stillFrame}>
                      <img
                        src={discoverArtwork + work.still}
                        alt={`${work.title}의 한 장면`}
                        loading="lazy"
                        style={{
                          left: `${(work.stillFrame.left / 745) * 100}%`,
                          top: `${(work.stillFrame.top / 330) * 100}%`,
                          width: `${(work.stillFrame.width / 745) * 100}%`,
                          height: `${(work.stillFrame.height / 330) * 100}%`,
                        }}
                      />
                    </div>
                    {credit && (
                      <figcaption>
                        {credit.prefix ?? '출처'} :{'\u00a0'}{' '}
                        {credit.href ? (
                          <a href={credit.href} target="_blank" rel="noreferrer">
                            {credit.label}
                          </a>
                        ) : (
                          credit.label
                        )}
                      </figcaption>
                    )}
                  </figure>
                </div>
                {quote && (
                  <blockquote className={styles.quote}>
                    <p lang={quote.lang ?? 'en'}>
                      {quote.lines.map((line, lineIndex) => (
                        <span key={line}>
                          {lineIndex > 0 && <br />}
                          {line}
                        </span>
                      ))}
                    </p>
                    <p className={styles.translation}>{quote.translation}</p>
                  </blockquote>
                )}
                <div className={styles.text}>
                  {paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        {article.closing && (
          <div className={styles.closingBlock}>
            <p className={styles.closing}>
              <RichText parts={article.closing} />
            </p>
            <hr className={styles.introRule} />
          </div>
        )}
        <section className={styles.related} aria-labelledby="related-content">
          <h2 id="related-content">관련 컨텐츠</h2>
          <ul className={styles.relatedList}>
            {relatedWorks.map((work, index) => {
              const path = workPath(work, related[index].data?.contentId);
              return (
                <li key={work.title} className={styles.relatedItem}>
                  <Link to={path} className={styles.relatedPoster} tabIndex={-1} aria-hidden="true">
                    {/* 시안에 포스터가 없는 작품은 빈 칸으로 둔다 */}
                    {work.poster && <img src={discoverArtwork + work.poster} alt="" loading="lazy" />}
                  </Link>
                  <div className={styles.relatedInfo}>
                    <div className={styles.relatedTitle}>
                      <RelatedTitleLink to={path} title={work.title} />
                      <button
                        type="button"
                        className={styles.save}
                        aria-label={`${work.title} 찜`}
                        aria-pressed={saved.has(work.title)}
                        onClick={() => {
                          setSaved((current) => {
                            const next = new Set(current);
                            if (!next.delete(work.title)) next.add(work.title);
                            return next;
                          });
                        }}
                      >
                        <Icon name="heart" size="m" />
                      </button>
                    </div>
                    <span className={styles.relatedMeta}>
                      {work.kind ?? '영화'} · {work.year}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <ArticlePager slug={article.slug} />
      </div>
    </div>
  );
}

/** 이전·다음 아티클: 발견 화면 목록(최신순) 순서를 따른다. 없는 쪽은 비워 둔다 */
function ArticlePager({ slug }: { slug: string }) {
  const index = featuredArticles.findIndex((item) => item.slug === slug);
  const previous = featuredArticles[index - 1];
  const next = featuredArticles[index + 1];
  return (
    <nav className={styles.pager} aria-label="다른 아티클">
      {previous ? (
        <Link className={styles.pagerLink} to={articlePath(previous.slug)} aria-label={`이전 아티클: ${previous.title}`}>
          <Icon name="chevron-left" size="s" circle className={styles.pagerIcon} />
          <span>{previous.title}</span>
        </Link>
      ) : (
        <span />
      )}
      <span className={styles.pagerDivider} aria-hidden="true" />
      {next ? (
        <Link className={`${styles.pagerLink} ${styles.pagerNext}`} to={articlePath(next.slug)} aria-label={`다음 아티클: ${next.title}`}>
          <span>{next.title}</span>
          <Icon name="chevron-right" size="s" circle className={styles.pagerIcon} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function EditorialArticlePage() {
  const { slug } = useParams();
  const article = featuredArticles.find((item) => item.slug === slug);
  useEffect(() => {
    document.scrollingElement?.scrollTo?.({ top: 0 });
  }, [slug]);

  return (
    <div className={styles.page}>
      {/* PD 이슈 #111(12/10): 아티클 목록이 아티클 모음 화면으로 옮겨갔으므로 돌아가기도 그쪽으로 */}
      <Link className={styles.back} to={ARTICLES_PATH}>
        <Icon name="chevron-left" size="m" />
        돌아가기
      </Link>
      {article ? <Article key={article.slug} article={article} /> : <StateView kind="empty" title="아티클을 찾을 수 없어요." />}
    </div>
  );
}
