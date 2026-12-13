import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { declineAgent, dismissAgent } from './agentStore';
import styles from './Agent.module.css';

export const AGENT_AVATAR = '/assets/figma/agent/avatar.webp';

/**
 * Figma Agent-001 · 추천하기 판단(6650:52885) / 지금은 괜찮아요 클릭 후(6650:52818), PD 리뷰 #133 12/13.
 * 화면 오른쪽 아래에 말풍선 274 × 163을 두고, 에이전트 100이 말풍선 오른쪽 아래에 걸친다. 닫기 24는 말풍선 오른쪽 위 모서리에 둔다.
 * 말풍선은 둥둥 떠 있다(#131)
 */
export function AgentBubble({ kind, onAccept }: { kind: 'offer' | 'guide'; onAccept?: () => void }) {
  const navigate = useNavigate();
  return (
    <aside className={styles.dock} aria-label="유레카 에이전트">
      <div className={styles.float}>
        <div className={styles.bubble}>
          <div className={styles.bubbleCopy}>
            {kind === 'offer' ? (
              <p className={styles.bubbleTitle}>아직 못 골랐다면 도와드릴게요!</p>
            ) : (
              <p className={styles.bubbleTitle}>
                유레카와 즐거운 시간을
                <br />
                보내고 계시는군요?
              </p>
            )}
            <p className={styles.bubbleSub}>
              {kind === 'offer' ? '오늘 보신 작품과 인물 바탕으로 추천해요' : '컨텐츠를 다양하게 발견해보세요!'}
            </p>
          </div>
          {kind === 'offer' ? (
            <div className={styles.bubbleActions}>
              <button type="button" className={styles.bubbleCta} onClick={onAccept}>
                같이 골라보기
                <Icon name="chevron-right" size="m" />
              </button>
              <button type="button" className={styles.later} onClick={declineAgent}>
                지금은 괜찮아요
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={styles.bubbleDiscover}
              onClick={() => {
                dismissAgent();
                void navigate('/discover');
              }}
            >
              <Icon name="compass" size="m" />
              발견하러 가기
              <Icon name="chevron-right" size="m" />
            </button>
          )}
        </div>
        <span className={styles.avatar}>
          <img src={AGENT_AVATAR} alt="" />
        </span>
        <button type="button" className={styles.agentClose} aria-label="에이전트 닫기" onClick={dismissAgent}>
          <Icon name="close" size="s" />
        </button>
      </div>
    </aside>
  );
}
