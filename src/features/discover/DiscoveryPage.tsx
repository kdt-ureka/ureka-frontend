import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HomeEditorRecommendations } from '@/features/home/HomeEditorRecommendations';
import { DiscoveryTrailers } from './DiscoveryTrailers';
import { articlePath, featuredArticles } from './editorial';
import styles from './DiscoveryPage.module.css';

type ArticleSort = 'latest' | 'popular';

export function DiscoveryPage() {
  const [sort, setSort] = useState<ArticleSort>('latest');
  const articles = [...featuredArticles].sort((a, b) => (sort === 'popular' ? b.views - a.views : b.published.localeCompare(a.published)));

  return (
    <div className={styles.page}>
      <DiscoveryTrailers />
      <HomeEditorRecommendations discovery />
      <section className={styles.articles} aria-labelledby="discover-articles-heading">
        <header className={styles.articleListHeader}>
          <h2 id="discover-articles-heading">아티클</h2>
          <select value={sort} aria-label="아티클 정렬" onChange={(event) => setSort(event.currentTarget.value as ArticleSort)}>
            <option value="latest">최신순</option>
            <option value="popular">인기순</option>
          </select>
        </header>
        <ul className={styles.articleList}>
          {articles.map((article) => (
            <li key={article.slug}>
              <Link to={articlePath(article.slug)} className={styles.articleLink}>
                <div className={styles.thumbnail}>
                  <img src={article.thumbnail} alt="" loading="lazy" />
                  <ul className={styles.tags} aria-label="에디터 태그">
                    {article.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </div>
                <h3>{article.title}</h3>
                <p>{article.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
