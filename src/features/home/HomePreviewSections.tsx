import { useState, type CSSProperties, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Chip } from '@/components/atoms/Chip';
import { IconButton } from '@/components/atoms/IconButton';
import { CurationCard } from '@/components/organisms/CurationCard';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import { editors, figmaTopTen, initialPending, mockTopTenByOtt, ottTabs, type TopTenItem } from '@/mocks/previewData';
import styles from './HomePage.module.css';

const topTenByOtt = Object.fromEntries(
  ottTabs.map((ott) => {
    const featured = mockTopTenByOtt[ott.id];
    const fallback = figmaTopTen.filter((item) => item.title !== featured.title);
    return [ott.id, [featured, ...fallback]];
  }),
) as Record<(typeof ottTabs)[number]['id'], TopTenItem[]>;

const TOP_TEN_PAGE_SIZE = 5;

/** Figma HOME-001 · 시청 확인 배너. 회원에게만 보이고, 답하거나 닫을 때까지 남는다 */
function WatchConfirm() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const [open, setOpen] = useState(true);
  const target = initialPending[0];
  if (status !== 'member' || !open) return null;
  return (
    <div className={styles.watchBanner}>
      <WatchConfirmBanner
        question={`어제 ‘${target.title}’ 보셨어요?`}
        caption="보러 가기를 누른 작품이에요"
        posterSrc={target.poster}
        onConfirm={() => void navigate('/evaluation')}
        onDeny={() => setOpen(false)}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

function TopTenCard({ item, rank }: { item: TopTenItem; rank: number }) {
  const card = (
    <article className={styles.topCard}>
      <div className={styles.posterWrap}>
        <img src={`/assets/figma/home/${item.poster}`} alt="" />
        <span className={styles.rank}>{rank}</span>
      </div>
      <div className={styles.topInfo}>
        <h3 className={styles.topTitle}>{item.title}</h3>
        <p className={styles.topMeta}>{item.meta}</p>
      </div>
    </article>
  );
  if (!item.contentId) return card;
  return (
    <Link className={styles.topLink} to={`/contents/${item.contentId}`}>
      {card}
    </Link>
  );
}

function SectionHeader({ id, title, lead }: { id: string; title: string; lead: string }) {
  return (
    <header className={styles.sectionHeader}>
      <h2 id={id} className={styles.sectionTitle}>
        {title}
      </h2>
      <p className={styles.sectionLead}>{lead}</p>
    </header>
  );
}

function BottomSections() {
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [selectedEditor, setSelectedEditor] = useState(0);
  const [selectedOtt, setSelectedOtt] = useState<(typeof ottTabs)[number]['id']>('netflix');
  const [topTenPage, setTopTenPage] = useState(0);
  const topTen = topTenByOtt[selectedOtt];
  const pageCount = Math.ceil(topTen.length / TOP_TEN_PAGE_SIZE);
  const ottLabel = ottTabs.find((ott) => ott.id === selectedOtt)?.label;

  // 큐레이션 목록 화면이 아직 없어서 카드 링크는 이동하지 않고 안내만 띄운다
  const pickEditor = (index: number) => (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest('a')) return;
    event.preventDefault();
    setSelectedEditor(index);
    setEditorMessage(`${editors[index].title} 큐레이션은 준비 중입니다.`);
  };

  return (
    <>
      <section className={styles.section} aria-labelledby="editor-title">
        <SectionHeader id="editor-title" title="에디터의 모먼트" lead="유레카의 에디터들이 선별한 상황별 큐레이션을 만나보세요!" />
        <div className={styles.editorGrid}>
          {editors.map((editor, index) => (
            <div className={styles.editorItem} key={editor.title} onClick={pickEditor(index)}>
              <CurationCard
                tags={editor.tags}
                title={editor.title}
                comment={editor.comment}
                byline={editor.editor}
                href="#"
                linkLabel={`${editor.count}편 보기`}
                highlighted={selectedEditor === index}
              />
            </div>
          ))}
        </div>
        {editorMessage && (
          <p className={styles.editorStatus} role="status">
            {editorMessage}
          </p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="top-ten-title">
        <SectionHeader id="top-ten-title" title="Top 10" lead="OTT 플랫폼 별 가장 HOT한 인기작들을 만나보세요!" />
        <div className={styles.ottFilter} role="group" aria-label="OTT 플랫폼">
          {ottTabs.map((ott) => (
            <Chip
              key={ott.id}
              size="s"
              state={selectedOtt === ott.id ? 'active' : 'default'}
              onClick={() => {
                setSelectedOtt(ott.id);
                setTopTenPage(0);
              }}
            >
              {ott.label}
            </Chip>
          ))}
        </div>
        <div className={styles.topCarousel} role="group" aria-label={`${ottLabel} Top 10`}>
          <div className={styles.topViewport}>
            <ol className={styles.topTrack} style={{ '--top-page': topTenPage } as CSSProperties}>
              {topTen.map((item, index) => (
                <li className={styles.topItem} key={`${item.title}-${item.contentId ?? 'figma'}`}>
                  <TopTenCard item={item} rank={index + 1} />
                </li>
              ))}
            </ol>
          </div>
          <IconButton
            className={`${styles.carouselButton} ${styles.carouselPrevious}`}
            icon="chevron-left"
            label="Top 10 이전 작품"
            variant="secondary"
            size="l"
            disabled={topTenPage === 0}
            onClick={() => setTopTenPage((page) => Math.max(0, page - 1))}
          />
          <IconButton
            className={`${styles.carouselButton} ${styles.carouselNext}`}
            icon="chevron-right"
            label="Top 10 다음 작품"
            variant="secondary"
            size="l"
            disabled={topTenPage >= pageCount - 1}
            onClick={() => setTopTenPage((page) => Math.min(pageCount - 1, page + 1))}
          />
        </div>
      </section>
    </>
  );
}

/** 이후 버전 기능의 시연용 구역. 운영 빌드에는 들어가지 않는다. top: 히어로 위 시청 확인 배너, bottom: 에디터의 모먼트와 Top 10 */
export function HomePreviewSections({ slot }: { slot: 'top' | 'bottom' }) {
  return slot === 'top' ? <WatchConfirm /> : <BottomSections />;
}
