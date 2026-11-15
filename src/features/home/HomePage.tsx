import { Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { HomePreviewSections } from '@/app/previewFeatures';
import { Button } from '@/components/atoms/Button';
import { RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import styles from './HomePage.module.css';

const people = [
  'hero-persona-1.png',
  'hero-persona-2.webp',
  'hero-persona-3.webp',
  'hero-persona-4.webp',
  'hero-persona-5.png',
  'hero-persona-6.png',
];

function PeopleCollage() {
  return (
    <div className={styles.people} aria-hidden="true">
      {people.map((name, index) => (
        <img
          key={`${name}-${index}`}
          className={`${styles.person} ${styles[`person${index + 1}`]}`}
          src={`/assets/figma/home/${name}`}
          alt=""
        />
      ))}
      <span className={styles.edgeFade} />
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>✧ AI 페르소나 추천</span>
          <h1 id="home-title">오늘 뭐 볼지, 고르기 어렵다면</h1>
          <p>지금 상황만 말해주세요. AI 페르소나가 딱 맞는 작품을 골라드려요.</p>
          <Button size="l" onClick={() => navigate(RECOMMEND_ENTRY_PATH)}>
            추천받기 <span aria-hidden="true">›</span>
          </Button>
        </div>
        <PeopleCollage />
      </section>

      {HomePreviewSections && (
        <Suspense fallback={null}>
          <HomePreviewSections />
        </Suspense>
      )}
    </div>
  );
}
