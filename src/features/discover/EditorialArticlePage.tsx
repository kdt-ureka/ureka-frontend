import { useQueries } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { StateView } from '@/components/molecules/StateView';
import { editorialWorkQuery } from './api';
import { EditorialBadge } from './EditorialBadge';
import { discoverArtwork, featuredArticles, type EditorialArticle, type EditorialRichText, type EditorialWork } from './editorial';
import styles from './EditorialArticlePage.module.css';

function workPath(work: EditorialWork, contentId?: string) {
  return contentId
    ? `/contents/${encodeURIComponent(contentId)}`
    : `/search/results?${new URLSearchParams({ q: work.title, type: 'content' })}`;
}

function RichText({ parts }: { parts: EditorialRichText }) {
  return <>{parts.map((part, index) => (typeof part === 'string' ? part : <strong key={index}>{part.strong}</strong>))}</>;
}

function Article({ article }: { article: EditorialArticle }) {
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const works = useQueries({ queries: article.sections.map(({ work }) => editorialWorkQuery(work)) });
  return (
    <div className={styles.column}>
      <header className={styles.hero}>
        <img className={styles.heroImage} src={article.banner} alt="" />
        <div className={styles.heroScrim}>
          <EditorialBadge />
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
          {article.sections.map(({ work, heading, credit, quote, paragraphs }, index) => {
            const contentId = works[index].data?.contentId;
            return (
              <section key={work.title} className={styles.section}>
                <div className={styles.media}>
                  <header className={styles.sectionHeader}>
                    <h2>
                      {String(index + 1).padStart(2, '0')}. {work.title} ({work.year}) :{'\u00a0'} {heading}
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
                        출처 :{'\u00a0'}{' '}
                        <a href={credit.href} target="_blank" rel="noreferrer">
                          {credit.label}
                        </a>
                      </figcaption>
                    )}
                  </figure>
                </div>
                {quote && (
                  <blockquote className={styles.quote}>
                    <p lang="en">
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
        <section className={styles.related} aria-labelledby="related-content">
          <div className={styles.relatedHead}>
            <h2 id="related-content">관련 컨텐츠</h2>
            {article.closing && (
              <p className={styles.relatedLead}>
                <RichText parts={article.closing} />
              </p>
            )}
          </div>
          <ul className={styles.relatedList}>
            {article.sections.map(({ work }, index) => {
              const path = workPath(work, works[index].data?.contentId);
              return (
                <li key={work.title} className={styles.relatedItem}>
                  <Link to={path} className={styles.relatedPoster} tabIndex={-1} aria-hidden="true">
                    <img src={discoverArtwork + work.poster} alt="" loading="lazy" />
                  </Link>
                  <div className={styles.relatedInfo}>
                    <div className={styles.relatedTitle}>
                      <Link to={path}>{work.title}</Link>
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
                    <span className={styles.relatedMeta}>영화 · {work.year}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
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
      <Link className={styles.back} to="/discover">
        <Icon name="chevron-left" size="m" />
        돌아가기
      </Link>
      {article ? <Article key={article.slug} article={article} /> : <StateView kind="empty" title="아티클을 찾을 수 없어요." />}
    </div>
  );
}
