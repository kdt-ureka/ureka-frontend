import { useEffect, useId, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { StateView } from '@/components/molecules/StateView';
import { conversationPath, NEW_CONVERSATION } from '@/features/chat/conversationRoutes';
import { cx } from '@/lib/cx';
import { AgentCard } from './AgentCard';
import { dismissAgent, type AgentKeyword, type AgentResult } from './agentStore';
import styles from './Agent.module.css';

export const AGENT_HEADER_ART = '/assets/figma/agent/header.webp';
export const AGENT_EMPTY_ART = '/assets/figma/agent/empty.webp';

/** 받침이 있으면 ‘은’, 없으면 ‘는’ (스릴러는 · 액션은) */
function topicParticle(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return '은(는)';
  return code % 28 === 0 ? '는' : '은';
}

/** Figma 장르: ‘오늘 스릴러는 어떠신가요?’ · 인물(6122:23021): ‘오늘 강동원의 출연작은 어떠신가요?’ */
function KeywordTitle({ keyword, id }: { keyword: AgentKeyword; id: string }) {
  return (
    <h2 id={id} className={styles.modalTitle}>
      오늘 <span className={styles.keyword}>{keyword.name}</span>
      {keyword.type === 'PERSON' ? '의 출연작은' : topicParticle(keyword.name)} 어떠신가요?
    </h2>
  );
}

/**
 * Figma Agent 결과 화면(6122:22846 3편 · 6122:22469 2편 · 6119:22236 1편 · 6115:22121 0편).
 * 보던 화면 위에 띄우고 사이드바는 가리지 않는다. 가장 잘 맞는 작품(첫 번째)은 3편이면 가운데, 2편이면 왼쪽에 두고 포커스를 유지한다.
 */
export function AgentResultModal({ keyword, result }: { keyword: AgentKeyword; result: AgentResult }) {
  const navigate = useNavigate();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const items = result.status === 'done' ? result.items : [];
  const count = items.length;

  useEffect(() => {
    panelRef.current?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissAgent();
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, []);

  // 1~2편이면 부족 안내(Figma 추천 2편 Toast: ‘조건에 맞는 작품을 2편 찾았어요.’)
  useEffect(() => {
    if (count > 0 && count < 3) notify(`조건에 맞는 작품을 ${count}편 찾았어요.`, 'error');
  }, [count]);

  const conversationId = result.status === 'loading' ? null : result.conversationId;
  const discover = () => {
    dismissAgent();
    void navigate('/discover');
  };
  const moreInChat = () => {
    dismissAgent();
    void navigate(conversationId ? conversationPath(conversationId) : NEW_CONVERSATION);
  };
  const actions = (
    <div className={cx(styles.modalActions, count === 3 && styles.modalActionsRow)}>
      <Button variant="tertiary" size="m" leadingIcon="compass" onClick={discover}>
        다른 작품을 직접 발견해볼래
      </Button>
      <Button size="m" leadingIcon="sparkle" onClick={moreInChat}>
        다른 작품을 추천 받고싶어
      </Button>
    </div>
  );
  const close = (
    <IconButton icon="close" label="닫기" variant="ghost" size="s" className={styles.modalClose} onClick={dismissAgent} />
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
          className={cx(styles.modal, noCards ? styles.modalEmpty : styles[`modal${count}` as const])}
        >
          {noCards ? (
            <>
              <div className={styles.emptyTop}>{close}</div>
              <div className={styles.emptyBody}>
                {result.status === 'loading' ? (
                  <StateView kind="loading" />
                ) : (
                  <>
                    <img className={styles.emptyArt} src={AGENT_EMPTY_ART} alt="" />
                    <div className={styles.modalHeading}>
                      <p className={styles.modalEyebrow}>아쉽게도 이번에는</p>
                      <h2 id={titleId} className={styles.modalTitle}>
                        {result.status === 'error' ? '추천을 불러오지 못했어요' : '조건의 맞는 작품을 찾지 못했어요'}
                      </h2>
                    </div>
                  </>
                )}
                {result.status !== 'loading' && actions}
              </div>
            </>
          ) : (
            <div className={styles.modalInner}>
              {close}
              <img className={styles.headerArt} src={AGENT_HEADER_ART} alt="" />
              <div className={styles.modalContent}>
                <div className={styles.modalMain}>
                  <div className={styles.modalHeading}>
                    <p className={styles.modalEyebrow}>오늘 볼 컨텐츠를 같이 골라 볼까요?</p>
                    <KeywordTitle keyword={keyword} id={titleId} />
                  </div>
                  <div className={styles.cards}>
                    {ordered.map((item) => (
                      <AgentCard key={item.content.contentId} item={item} best={item === items[0]} />
                    ))}
                  </div>
                </div>
                {actions}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
