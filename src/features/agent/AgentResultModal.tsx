import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notify } from '@/app/notice';
import { Icon } from '@/components/atoms/Icon';
import { StateView } from '@/components/molecules/StateView';
import { conversationPath, NEW_CONVERSATION } from '@/features/chat/conversationRoutes';
import { cx } from '@/lib/cx';
import { AgentCard } from './AgentCard';
import { dismissAgent, type AgentKeyword, type AgentResult } from './agentStore';
import styles from './Agent.module.css';

export const AGENT_HEADER_ART = '/assets/figma/agent/header.webp';
export const AGENT_EMPTY_ART = '/assets/figma/agent/empty.webp';

/**
 * 제목(Figma 6650:55693): ‘지금 스릴러 장르에 관심 있으신 것 같아요, 이건 어때요?’ ·
 * 인물(6650:56582): ‘지금 강동원 배우의 출연작에 관심 있으신 것 같아요, 이건 어때요?’
 */
function KeywordTitle({ keyword, id }: { keyword: AgentKeyword; id: string }) {
  return (
    <h2 id={id} className={styles.modalTitle}>
      지금 <span className={styles.keyword}>{keyword.name}</span>
      {keyword.type === 'PERSON' ? ' 배우의 출연작에' : ' 장르에'} 관심 있으신 것 같아요, 이건 어때요?
    </h2>
  );
}

/** Figma icon/logo(유레카 번개) 20 · brand/primary */
function LogoIcon() {
  return (
    <svg className={styles.logoIcon} width={20} height={20} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M14 2.57031L9.52292 8.24136H12.0585L8.09967 13.4296H2L6.38538 7.94217H3.82591L7.88438 2.57031H14Z" />
    </svg>
  );
}

/**
 * Figma Agent 결과 화면(PD 리뷰 #133 12/13: 6650:55687 3편 · 6650:56223 2편 · 6650:56448 1편 · 6115:22121 0편).
 * 보던 화면 위에 띄우고 사이드바는 가리지 않는다. 가장 잘 맞는 작품(첫 번째)은 3편이면 가운데, 2편이면 왼쪽에 두고 ‘유레카 Pick !’으로 표시한다
 */
export function AgentResultModal({ keyword, result }: { keyword: AgentKeyword; result: AgentResult }) {
  const navigate = useNavigate();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [ignored, setIgnored] = useState<string[]>([]);
  const all = result.status === 'done' ? result.items : [];
  const items = all.filter((item) => !ignored.includes(item.content.contentId));
  const count = items.length;

  useEffect(() => {
    panelRef.current?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissAgent();
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, []);

  // 1~2편이면 부족 안내(Figma 추천 2편 · 1편 Toast: ‘조건에 맞는 작품을 2편 찾았어요.’)
  const found = all.length;
  useEffect(() => {
    if (found > 0 && found < 3) notify(`조건에 맞는 작품을 ${found}편 찾았어요.`, 'error');
  }, [found]);

  const conversationId = result.status === 'loading' ? null : result.conversationId;
  const discover = () => {
    dismissAgent();
    void navigate('/discover');
  };
  const moreInChat = () => {
    dismissAgent();
    void navigate(conversationId ? conversationPath(conversationId) : NEW_CONVERSATION);
  };
  const discoverButton = (
    <button type="button" className={cx(styles.actionButton, styles.actionSecondary)} onClick={discover}>
      <Icon name="compass" size="m" />
      직접 더 둘러볼래
    </button>
  );
  const moreButton = (
    <button type="button" className={cx(styles.actionButton, styles.actionBrand)} onClick={moreInChat}>
      <LogoIcon />
      다른 작품 추천 받을래
    </button>
  );
  const close = (
    <button type="button" className={styles.modalClose} aria-label="닫기" onClick={dismissAgent}>
      <Icon name="close" size="s" />
    </button>
  );

  // 3편이면 가장 잘 맞는 작품을 가운데에 둔다
  const ordered = count === 3 ? [items[1], items[0], items[2]] : items;
  const noCards = result.status !== 'done' || count === 0;

  return (
    <div className={styles.overlay}>
      <div className={styles.overlayInner}>
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={cx(styles.modal, noCards ? styles.modalEmpty : count === 3 ? styles.modalWide : styles.modalNarrow)}
        >
          {close}
          {noCards ? (
            <div className={styles.emptyBody}>
              {result.status === 'loading' ? (
                <StateView kind="loading" />
              ) : (
                <>
                  <div className={styles.emptyIntro}>
                    <img className={styles.emptyArt} src={AGENT_EMPTY_ART} alt="" />
                    <div className={styles.modalHeading}>
                      <p className={styles.modalEyebrow}>아쉽게도 이번에는</p>
                      <h2 id={titleId} className={styles.modalTitle}>
                        {result.status === 'error' ? '추천을 불러오지 못했어요.' : '조건의 맞는 작품을 찾지 못했어요.'}
                      </h2>
                    </div>
                  </div>
                  <div className={styles.modalActions}>
                    {moreButton}
                    {discoverButton}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className={styles.modalInner}>
              <div className={styles.modalIntro}>
                <img className={styles.headerArt} src={AGENT_HEADER_ART} alt="" />
                <div className={styles.modalHeading}>
                  <p className={styles.modalEyebrow}>오늘 볼 컨텐츠, 같이 골라 볼까요?</p>
                  <KeywordTitle keyword={keyword} id={titleId} />
                </div>
              </div>
              <div className={styles.cards}>
                {ordered.map((item) => (
                  <AgentCard
                    key={item.content.contentId}
                    item={item}
                    best={item === items[0]}
                    onIgnored={() => setIgnored((current) => [...current, item.content.contentId])}
                  />
                ))}
              </div>
              <div className={cx(styles.modalActions, count === 3 && styles.modalActionsRow)}>
                {discoverButton}
                {moreButton}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
