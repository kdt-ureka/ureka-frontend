import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import { chatTextSchema } from '@/features/validation';
import { HomeEditorRecommendations } from './HomeEditorRecommendations';
import { HomeFooter } from './HomeFooter';
import { HomePopularSearches } from './HomePopularSearches';
import { HomeTopTen } from './HomeTopTen';
import { HomeWatchConfirm } from './HomeWatchConfirm';
import styles from './HomePage.module.css';

export function HomePage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string>();

  function handleRecommend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prompt.trim()) {
      void navigate(RECOMMEND_ENTRY_PATH);
      return;
    }
    const parsed = chatTextSchema.safeParse(prompt);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    void navigate(RECOMMEND_ENTRY_PATH, { state: { recommendationPrompt: parsed.data } });
  }

  return (
    <div className={styles.home}>
      <HomeWatchConfirm />

      <section className={styles.hero} aria-labelledby="home-title">
        <span className={styles.eyebrow}>
          UREKA 추천 <Icon name="sparkle" size="m" />
        </span>
        <h1 id="home-title" className={styles.heroTitle}>
          오늘 뭐 볼지 고민된다면, 골라드릴게요.
        </h1>
        <p className={styles.heroLead}>취향부터 지금 기분, 보고 싶은 상황까지 알려주시면 당신에게 딱 맞는 작품을 추천해 드려요.</p>

        <form className={styles.recommendForm} onSubmit={handleRecommend}>
          <input
            className={styles.recommendInput}
            aria-label="추천받고 싶은 내용"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'home-recommend-error' : undefined}
            autoComplete="off"
            placeholder="오늘 저녁 먹으면서 혼자 볼 재밌는 거 추천해줘"
            value={prompt}
            onChange={(event) => {
              setPrompt(event.target.value);
              setError(undefined);
            }}
          />
          <Button className={styles.recommendButton} size="l" type="submit" trailingIcon="chevron-right">
            추천받기
          </Button>
        </form>
        {error && (
          <p id="home-recommend-error" className={styles.recommendError} role="alert">
            {error}
          </p>
        )}
        <HomePopularSearches />
      </section>

      <HomeEditorRecommendations />
      <HomeTopTen />
      <HomeFooter />
    </div>
  );
}
