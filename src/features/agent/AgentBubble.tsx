import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { declineAgent, dismissAgent } from './agentStore';
import styles from './Agent.module.css';

export const AGENT_AVATAR = '/assets/figma/agent/avatar.webp';

/**
 * Figma Agent-001 · 추천하기 판단(6108:21981) / 지금은 괜찮아요 클릭 후(6319:30316).
 * 화면 오른쪽 아래의 말풍선 232 + 12 + 에이전트 100. 말풍선은 둥둥 떠 있다(#131).
 */
export function AgentBubble({ kind, onAccept }: { kind: 'offer' | 'guide'; onAccept?: () => void }) {
  const navigate = useNavigate();
  return (
    <aside className={styles.dock} aria-label="유레카 에이전트">
      <div className={styles.bubble}>
        {kind === 'offer' ? (
          <>
            <div className={styles.bubbleCopy}>
              <p className={styles.bubbleTitle}>아직 못 골랐다면 도와드릴게요!</p>
              <p className={styles.bubbleSub}>오늘 보신 작품과 인물 바탕으로 추천해요</p>
            </div>
            <div className={styles.bubbleActions}>
              <Button size="s" fullWidth trailingIcon="chevron-right" onClick={onAccept}>
                같이 골라보기
              </Button>
              <button type="button" className={styles.later} onClick={declineAgent}>
                지금은 괜찮아요
              </button>
            </div>
          </>
        ) : (
          <>
            <div className={`${styles.bubbleCopy} ${styles.bubbleCopyGuide}`}>
              <p className={styles.bubbleTitle}>
                유레카와 즐거운 시간을
                <br />
                보내고 계시는군요?
              </p>
              <p className={styles.bubbleSub}>컨텐츠를 더 다양하게 발견해보세요!</p>
            </div>
            <div className={styles.bubbleActions}>
              <Button
                size="s"
                fullWidth
                trailingIcon="chevron-right"
                onClick={() => {
                  dismissAgent();
                  void navigate('/discover');
                }}
              >
                발견하러 가기
              </Button>
            </div>
          </>
        )}
      </div>
      <div className={styles.agent}>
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
