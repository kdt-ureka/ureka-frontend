import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { Menu } from '@/components/organisms/Menu';
import { HomeEditorRecommendations } from '@/features/home/HomeEditorRecommendations';
import { DiscoveryTrailers } from './DiscoveryTrailers';
import { articlePath, featuredArticles } from './editorial';
import styles from './DiscoveryPage.module.css';

type ArticleSort = 'latest' | 'views';

/** PD 리뷰(#112): 최신순(등록일) / 조회순(페이지 조회수) */
const SORT_LABELS: Record<ArticleSort, string> = { latest: '최신순', views: '조회순' };

export function DiscoveryPage() {
  const [sort, setSort] = useState<ArticleSort>('latest');
  const [sortOpen, setSortOpen] = useState(false);
  const articles = [...featuredArticles].sort((a, b) => (sort === 'views' ? b.views - a.views : b.published.localeCompare(a.published)));

  return (
    <div className={styles.page}>
      <DiscoveryTrailers />
      <HomeEditorRecommendations discovery />
      <section className={styles.articles} aria-labelledby="discover-articles-heading">
        <header className={styles.articleListHeader}>
          <h2 id="discover-articles-heading">아티클</h2>
          {/* Figma Sort(4673:69387) · Sort menu(4889:44531) */}
          <div className={styles.sort}>
            <Button
              variant="tertiary"
              size="s"
              trailingIcon={sortOpen ? 'chevron-up' : 'chevron-down'}
              aria-haspopup="menu"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((value) => !value)}
            >
              {SORT_LABELS[sort]}
            </Button>
            {sortOpen && (
              <div className={styles.sortMenu}>
                <Menu
                  label="아티클 정렬"
                  items={(Object.keys(SORT_LABELS) as ArticleSort[]).map((key) => ({ key, label: SORT_LABELS[key] }))}
                  value={sort}
                  onSelect={(key) => {
                    setSort(key as ArticleSort);
                    setSortOpen(false);
                  }}
                  onClose={() => setSortOpen(false)}
                />
              </div>
            )}
          </div>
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
