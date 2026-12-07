import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { TabList } from '@/components/organisms/TabList';
import { initialCompleted, wishedWorks } from '@/mocks/previewData';
import styles from './MyPage.module.css';

type Kind = 'wished' | 'rated';
type Work = { title: string; meta: string; poster: string };

/** 찜·평가 API가 없어 고정 시연 데이터를 쓴다(docs/temporary-decisions.md). 저장하지 않는다 */
const LISTS: Record<Kind, Work[]> = {
  wished: wishedWorks.map(([title, meta, poster]) => ({ title, meta, poster: `/assets/figma/home/${poster}` })),
  rated: initialCompleted.map(({ title, poster, meta }) => ({ title, meta, poster })),
};

/**
 * Figma MYPAGE-001(5345:26224) ‘찜 / 평가 완료’ 탭 카드. 탭 옆에 총 편수, 아래에 최근 작품 5개와 더보기.
 * 찜 더보기 화면은 추후 추가 예정이라(#116) 찜 탭의 더보기는 자리만 두고 이동하지 않는다. 평가 완료 더보기는 평가 > 평가 완료 탭으로 간다
 */
export function MyPageActivity() {
  const [kind, setKind] = useState<Kind>('wished');
  const tabs = [
    { key: 'wished', label: `찜 ${LISTS.wished.length}` },
    { key: 'rated', label: `평가 완료 ${LISTS.rated.length}` },
  ];

  return (
    <section className={styles.activity} aria-label="찜과 평가">
      <div className={styles.activityTabs}>
        <TabList label="찜과 평가" tabs={tabs} value={kind} idPrefix="mypage" onChange={(key) => setKind(key as Kind)} />
        <p className={styles.activityTotal}>총 {LISTS[kind].length}편</p>
      </div>
      <div id={`mypage-panel-${kind}`} role="tabpanel" aria-labelledby={`mypage-tab-${kind}`} className={styles.activityPanel}>
        <div className={styles.workRow}>
          {LISTS[kind].slice(0, 5).map((work, index) => (
            <article className={styles.work} key={`${work.title}-${index}`}>
              <Poster src={work.poster} alt="" className={styles.workPoster} />
              <div className={styles.workInfo}>
                <h3>{work.title}</h3>
                {work.meta && <p>{work.meta}</p>}
              </div>
            </article>
          ))}
        </div>
        {kind === 'rated' ? (
          <Link to="/evaluation?tab=completed" className={styles.more}>
            더보기
            <Icon name="plus" size="s" />
          </Link>
        ) : (
          <span className={styles.more} aria-disabled="true">
            더보기
            <Icon name="plus" size="s" />
          </span>
        )}
      </div>
    </section>
  );
}
