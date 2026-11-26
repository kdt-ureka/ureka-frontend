import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { CurationCard } from '@/components/organisms/CurationCard';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import { editors, initialPending } from '@/mocks/previewData';
import styles from './HomePage.module.css';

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
    </>
  );
}

/** 이후 버전 기능의 시연용 구역. 운영 빌드에는 들어가지 않는다. top: 히어로 위 시청 확인 배너, bottom: 에디터의 모먼트 */
export function HomePreviewSections({ slot }: { slot: 'top' | 'bottom' }) {
  return slot === 'top' ? <WatchConfirm /> : <BottomSections />;
}
