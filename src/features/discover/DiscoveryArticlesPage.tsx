import { HomeEditorRecommendations } from '@/features/home/HomeEditorRecommendations';
import { HomeFooter } from '@/features/home/HomeFooter';
import { DiscoveryArticleList } from './DiscoveryArticleList';
import styles from './DiscoveryPage.module.css';

/** Figma SHORTS-002(5958:92099): 발견 › 에디터 아티클 모음 · 에디터의 발견 · 아티클 · 푸터 (PD 이슈 #111, 12/10) */
export function DiscoveryArticlesPage() {
  return (
    <div className={`${styles.page} ${styles.articlesPage}`}>
      <div className={styles.content}>
        <HomeEditorRecommendations discovery titleAs="h1" />
        <DiscoveryArticleList />
      </div>
      <HomeFooter />
    </div>
  );
}
