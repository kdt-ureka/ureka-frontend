import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { Snackbar } from '@/components/molecules/Snackbar';
import { TabList } from '@/components/organisms/TabList';
import { CompletedEvaluationCard, type CompletedDraft } from '@/features/evaluation/CompletedEvaluationCard';
import { initialCompleted, wishedWorks, type Completed } from '@/mocks/previewData';
import styles from './MyPage.module.css';

type Kind = 'wished' | 'rated';
type Work = { title: string; meta: string; poster: string };

/** 찜·평가 API가 없어 고정 시연 데이터를 쓴다(docs/temporary-decisions.md). 저장하지 않는다 */
const WISHED: Work[] = wishedWorks.map(([title, meta, poster]) => ({ title, meta, poster: `/assets/figma/home/${poster}` }));

/** Figma MYPAGE 평가 완료(4813:34436): 최근 평가 4편을 평가 화면과 같은 카드로 보여 준다 */
const RATED_LIMIT = 4;

/**
 * Figma MYPAGE-001(5345:26224) ‘찜 / 평가 완료’ 탭 카드. 아래에 더보기(총 편수는 PD 리뷰 #119로 뺐다).
 * 찜: 최근 작품 5개 포스터. 찜 더보기 화면은 추후 추가 예정이라(#116) 자리만 두고 이동하지 않는다.
 * 평가 완료(4813:34436): 최근 평가 카드 4개(펼쳐서 별점·리뷰 수정, ×로 지우기) → 더보기는 평가 > 평가 완료 탭으로 간다
 */
export function MyPageActivity() {
  const [kind, setKind] = useState<Kind>('wished');
  const [rated, setRated] = useState<Completed[]>(initialCompleted);
  const [editing, setEditing] = useState<CompletedDraft | null>(null);
  const [removed, setRemoved] = useState<{ item: Completed; index: number } | null>(null);
  const tabs = [
    { key: 'wished', label: `찜 ${WISHED.length}` },
    { key: 'rated', label: `평가 완료 ${rated.length}` },
  ];

  const save = () => {
    if (!editing?.rating) return;
    setRated((values) => values.map((value) => (value.id === editing.id ? { ...value, rating: editing.rating, review: editing.review } : value)));
    setEditing(null);
  };
  const remove = (item: Completed) => {
    setRemoved({ item, index: rated.findIndex((value) => value.id === item.id) });
    setRated((values) => values.filter((value) => value.id !== item.id));
    setEditing((draft) => (draft?.id === item.id ? null : draft));
  };
  const undo = () => {
    if (!removed) return;
    setRated((values) => [...values.slice(0, removed.index), removed.item, ...values.slice(removed.index)]);
    setRemoved(null);
  };

  return (
    <section className={styles.activity} aria-label="찜과 평가">
      <div className={styles.activityTabs}>
        <TabList label="찜과 평가" tabs={tabs} value={kind} idPrefix="mypage" onChange={(key) => setKind(key as Kind)} />
      </div>
      <div id={`mypage-panel-${kind}`} role="tabpanel" aria-labelledby={`mypage-tab-${kind}`} className={styles.activityPanel}>
        {kind === 'wished' ? (
          <>
            <div className={styles.workRow}>
              {WISHED.slice(0, 5).map((work, index) => (
                <article className={styles.work} key={`${work.title}-${index}`}>
                  <Poster src={work.poster} alt="" className={styles.workPoster} />
                  <div className={styles.workInfo}>
                    <h3>{work.title}</h3>
                    {work.meta && <p>{work.meta}</p>}
                  </div>
                </article>
              ))}
            </div>
            <span className={styles.more} aria-disabled="true">
              더보기
              <Icon name="plus" size="s" />
            </span>
          </>
        ) : (
          <>
            <div className={styles.ratedList}>
              {rated.slice(0, RATED_LIMIT).map((item) => (
                <CompletedEvaluationCard
                  key={item.id}
                  variant="mypage"
                  item={item}
                  editing={editing?.id === item.id ? editing : null}
                  onEdit={() => setEditing({ id: item.id, rating: item.rating, review: item.review })}
                  onCancel={() => setEditing(null)}
                  onChange={setEditing}
                  onSave={save}
                  onRemove={() => remove(item)}
                />
              ))}
            </div>
            <Link to="/evaluation?tab=completed" className={styles.more}>
              더보기
              <Icon name="plus" size="s" />
            </Link>
          </>
        )}
      </div>
      {removed && (
        <div className={styles.snackbar}>
          <Snackbar message={`‘${removed.item.title}’ 평가를 지웠어요`} actionLabel="되돌리기" onAction={undo} />
        </div>
      )}
    </section>
  );
}
