import { useNavigate } from 'react-router-dom';
import { ButtonLink } from '@/components/atoms/Button';
import { HomeEditorRecommendations } from '@/features/home/HomeEditorRecommendations';
import { HomeFooter } from '@/features/home/HomeFooter';
import { DiscoveryTrailers } from './DiscoveryTrailers';
import { ARTICLES_PATH } from './editorial';
import styles from './DiscoveryPage.module.css';

/** Figma SHORTS-001(6099:19823): 취향의 발견 · 에디터의 발견 · 아티클 더보기 · 푸터 (PD 이슈 #111, 12/10) */
export function DiscoveryPage() {
  const navigate = useNavigate();
  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <DiscoveryTrailers />
        <HomeEditorRecommendations discovery />
        {/* Figma Button(6099:20510): Tertiary M · 아티클 모음(SHORTS-002)으로 간다 */}
        <ButtonLink
          href={ARTICLES_PATH}
          variant="tertiary"
          trailingIcon="chevron-right"
          className={styles.moreArticles}
          onClick={(event) => {
            event.preventDefault();
            navigate(ARTICLES_PATH);
          }}
        >
          아티클 더보기
        </ButtonLink>
      </div>
      <HomeFooter />
    </div>
  );
}
