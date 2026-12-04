import { useQueries } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { StateView } from '@/components/molecules/StateView';
import { editorialWorkQuery } from './api';
import { discoverArtwork, featuredArticles, type EditorialArticle, type EditorialWork } from './editorial';
import styles from './DiscoveryPage.module.css';

function workPath(work: EditorialWork, contentId?: string) {
  return contentId
    ? `/contents/${encodeURIComponent(contentId)}`
    : `/search/results?${new URLSearchParams({ q: work.title, type: 'content' })}`;
}

function Article({ article }: { article: EditorialArticle }) {
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const works = useQueries({ queries: article.sections.map(({ work }) => editorialWorkQuery(work)) });
  return (
    <>
      <header className={styles.articleHero}>
        <img src={article.banner} alt="" />
        <div>
          <h1>{article.title}</h1>
          <p>
            <time dateTime={article.published}>{article.published.replaceAll('-', '.')}</time> by {article.author}
          </p>
        </div>
      </header>
      <div className={styles.articleBody}>
        <p>{article.summary}</p>
        {article.sections.map(({ work, heading, paragraphs }, index) => {
          const contentId = works[index].data?.contentId;
          return (
            <section key={work.title} className={styles.articleSection}>
              <header>
                <h2>
                  {String(index + 1).padStart(2, '0')}. {work.title} ({work.year}) — {heading}
                </h2>
                <Link to={workPath(work, contentId)} aria-label={`${work.title} ${contentId ? '작품 상세보기' : '작품 검색'}`}>
                  {contentId ? '작품 상세보기' : '작품 검색'} <Icon name="link-external" size="s" />
                </Link>
              </header>
              <figure>
                <img src={discoverArtwork + work.still} alt={`${work.title}의 한 장면`} loading="lazy" />
                <figcaption>〈{work.title}〉 스틸</figcaption>
              </figure>
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          );
        })}
        <section className={styles.related} aria-labelledby="related-content">
          <h2 id="related-content">관련 콘텐츠</h2>
          <ul>
            {article.sections.map(({ work }, index) => {
              const contentId = works[index].data?.contentId;
              return (
                <li key={work.title} className={styles.relatedItem}>
                  <Link to={workPath(work, contentId)}>
                    <Poster src={discoverArtwork + work.poster} alt="" />
                    <strong>{work.title}</strong>
                    <span>영화 · {work.year}</span>
                  </Link>
                  <IconButton
                    size="s"
                    className={styles.save}
                    icon="heart"
                    label={`${work.title} 찜`}
                    aria-pressed={saved.has(work.title)}
                    onClick={() => {
                      setSaved((current) => {
                        const next = new Set(current);
                        if (!next.delete(work.title)) next.add(work.title);
                        return next;
                      });
                    }}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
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
        <Icon name="chevron-left" size="s" /> 돌아가기
      </Link>
      {article ? <Article key={article.slug} article={article} /> : <StateView kind="empty" title="아티클을 찾을 수 없어요." />}
    </div>
  );
}
