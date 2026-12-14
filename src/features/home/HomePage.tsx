import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import { chatTextSchema } from '@/features/validation';
import { HomeEditorRecommendations } from './HomeEditorRecommendations';
import { HomeFooter } from './HomeFooter';
import { HomePopularSearches } from './HomePopularSearches';
import { HomeTopTen } from './HomeTopTen';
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
      <section className={styles.hero} aria-labelledby="home-title">
        {/* Figma 6767:65284(PD 리뷰 #130 12/14): 번개 아이콘(brand/hover)을 글자 앞에 둔다 */}
        <span className={styles.eyebrow}>
          <svg className={styles.eyebrowIcon} width={20} height={20} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M17.5 3.21289L11.9036 10.3017H15.0731L10.1246 16.787H2.5L7.98173 9.92771H4.78239L9.85548 3.21289H17.5Z" />
          </svg>
          UREKA 추천
        </span>
        <h1 id="home-title" className={styles.heroTitle}>
          오늘 뭘 볼지 고민된다면, 골라드릴게요.
        </h1>
        <p className={styles.heroLead}>취향부터 지금 기분, 상황까지 알려주시면 알맞은 작품을 추천해 드려요.</p>

        <form className={styles.recommendForm} onSubmit={handleRecommend}>
          <input
            className={styles.recommendInput}
            aria-label="추천받고 싶은 내용"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'home-recommend-error' : undefined}
            autoComplete="off"
            placeholder=" 예)   밥 먹으면서 혼자 볼 예능 추천해줘"
            value={prompt}
            onChange={(event) => {
              setPrompt(event.target.value);
              setError(undefined);
            }}
          />
          <Button className={styles.recommendButton} size="m" type="submit" trailingIcon="chevron-right">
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
