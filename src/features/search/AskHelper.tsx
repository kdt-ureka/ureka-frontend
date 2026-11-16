import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { SearchHelper } from '@/components/molecules/SearchHelper';
import { RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import styles from './SearchPage.module.css';

export const ASK_HELPER_LABEL = 'AI 페르소나에게 물어보기';
const ASK_ART = '/assets/figma/character/mascot-laptop.webp';

/**
 * 검색 화면 오른쪽 도우미. 처음엔 Search Helper(말풍선 + 마스코트)만 보이고,
 * 누르면 Figma ‘SEARCH-001 · 챗봇 선택 후’ 카드로 바뀌어 AI 추천 진입(/persona)으로 보낸다.
 */
export function AskHelper({ open: initialOpen = false }: { open?: boolean }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(initialOpen);

  if (!open) {
    return (
      <button type="button" className={styles.helperTrigger} aria-label={ASK_HELPER_LABEL} onClick={() => setOpen(true)}>
        <SearchHelper />
      </button>
    );
  }

  return (
    <div className={styles.ask}>
      <section className={styles.askCard} aria-label={ASK_HELPER_LABEL}>
        <img className={styles.askArt} src={ASK_ART} alt="" />
        <p className={styles.askMessage}>상황이나 분위기만 말해도 찾아주는 AI 페르소나에게 물어보세요!</p>
        <div className={styles.askAction}>
          <p className={styles.askExample}>예 ) 시간을 되돌리는 일본 애니</p>
          <Button size="l" trailingIcon="chevron-right" className={styles.askButton} onClick={() => navigate(RECOMMEND_ENTRY_PATH)}>
            물어보러 가기
          </Button>
        </div>
      </section>
      <button type="button" className={styles.askClose} aria-label="닫기" onClick={() => setOpen(false)}>
        <Icon name="close" size="l" circle />
      </button>
    </div>
  );
}
