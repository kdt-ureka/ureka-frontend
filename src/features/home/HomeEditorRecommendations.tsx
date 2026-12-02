import { useState, type MouseEvent } from 'react';
import { CurationCard } from '@/components/organisms/CurationCard';
import { cx } from '@/lib/cx';
import { editors } from '@/mocks/previewData';
import styles from './HomePage.module.css';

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

export function HomeEditorRecommendations() {
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [selectedEditor, setSelectedEditor] = useState<number | null>(null);

  // 큐레이션 목록 화면이 아직 없어서 카드 링크는 이동하지 않고 안내만 띄운다
  const pickEditor = (index: number) => (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest('a')) return;
    event.preventDefault();
    setSelectedEditor(index);
    setEditorMessage(`${editors[index].title} 큐레이션은 준비 중입니다.`);
  };

  return (
    <section className={cx(styles.section, styles.editorSection)} aria-labelledby="editor-title">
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
  );
}
