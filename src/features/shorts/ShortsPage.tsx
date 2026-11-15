import { useState } from 'react';
import { notify } from '@/app/notice';
import { Icon } from '@/components/atoms/Icon';
import { VisuallyHidden } from '@/components/atoms/VisuallyHidden';
import { ShortsPlayer } from '@/components/organisms/ShortsPlayer';
import { shorts } from '@/mocks/previewData';
import styles from './ShortsPage.module.css';

const NOT_READY = '숏츠 작품 상세 연결은 준비 중입니다.';

/** Figma SHORTS-001(줄거리 접힘) · SHORTS-002(펼침). 이후 버전 시연용 화면이라 영상 대신 고정 이미지를 쓴다 */
export function ShortsPage() {
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState<ReadonlySet<number>>(new Set());
  const current = shorts[index];
  const move = (step: number) => setIndex((value) => (value + step + shorts.length) % shorts.length);

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>
        <VisuallyHidden>숏츠</VisuallyHidden>
      </h1>
      <ShortsPlayer
        // 다른 숏츠로 넘어가면 줄거리 펼침 상태를 처음으로 되돌린다
        key={index}
        className={styles.player}
        video={<img src={current.image} alt={`${current.title} 장면`} />}
        info={{ reason: current.match, title: current.title, tags: current.meta.split(' · '), description: current.description }}
        progress={(index + 1) / shorts.length}
        saved={saved.has(index)}
        onSave={() =>
          setSaved((value) => {
            const next = new Set(value);
            if (!next.delete(index)) next.add(index);
            return next;
          })
        }
        onShare={() => notify('숏츠 공유는 준비 중입니다.')}
        onDetail={() => notify(NOT_READY)}
      />
      <div className={styles.nav}>
        <button type="button" className={styles.navButton} aria-label="이전 숏츠" onClick={() => move(-1)}>
          <Icon name="chevron-up" size="l" circle />
        </button>
        <button type="button" className={styles.navButton} aria-label="다음 숏츠" onClick={() => move(1)}>
          <Icon name="chevron-down" size="l" circle />
        </button>
      </div>
    </div>
  );
}
