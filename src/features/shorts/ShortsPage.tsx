import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { notify } from '@/app/notice';
import { shorts } from '@/mocks/previewData';
import styles from './ShortsPage.module.css';

export function ShortsPage() {
  const [index, setIndex] = useState(0);
  const current = shorts[index];
  return (
    <div className={styles.page}>
      <section className={styles.player} aria-label="숏츠 플레이어">
        <img src={current.image} alt="출근은 내일의 장면" />
        <div className={styles.scrim} />
        <div className={styles.copy}>
          <p className={styles.match}>
            <span aria-hidden="true" /> 재미있게 본 ‘오늘도 한끼’와 비슷해요
          </p>
          <h1>{current.title}</h1>
          <p className={styles.meta}>{current.meta}</p>
          <p>
            {current.description}{' '}
            <button type="button" className={styles.more} onClick={() => notify('숏츠 작품 상세 연결은 준비 중입니다.')}>
              더 보기
            </button>
          </p>
        </div>
        <div className={styles.actions}>
          <button type="button" aria-label="이전 숏츠" onClick={() => setIndex((value) => (value - 1 + shorts.length) % shorts.length)}>
            <Icon name="chevron-up" size="l" />
          </button>
          <button type="button" aria-label="다음 숏츠" onClick={() => setIndex((value) => (value + 1) % shorts.length)}>
            <Icon name="chevron-down" size="l" />
          </button>
        </div>
        <div className={styles.progress} aria-hidden="true">
          <span style={{ width: `${((index + 1) / shorts.length) * 100}%` }} />
        </div>
        <Button className={styles.detailButton} variant="secondary" size="s" onClick={() => notify('숏츠 작품 상세 연결은 준비 중입니다.')}>
          작품 상세
        </Button>
      </section>
    </div>
  );
}
