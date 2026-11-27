import { useMemo } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { ContentSummary } from './api/contract';

/**
 * 보러 가기·별점·찜 기록. 평가·찜 API가 아직 없어서 이 브라우저에만 저장한다(1차 사용성 테스트용).
 * 서버 API가 생기면 이 저장소를 API 호출로 바꾼다. 로그아웃하면 지운다.
 */

/** 목록에 그릴 만큼만 남긴 작품 정보 */
export interface ActivityWork {
  contentId: string;
  title: string;
  posterUrl: string | null;
  releaseYear: number | null;
}

export interface WatchRecord extends ActivityWork {
  /** 보러 가기를 누른 시각(ms) */
  at: number;
}

export interface RatingRecord extends ActivityWork {
  rating: number;
  review: string;
  at: number;
}

export interface WishRecord extends ActivityWork {
  at: number;
}

interface ActivityState {
  watched: Record<string, WatchRecord>;
  ratings: Record<string, RatingRecord>;
  wishes: Record<string, WishRecord>;
  /** 평가 요청을 닫은 작품. 다시 보러 가기를 누르면 요청이 돌아온다 */
  dismissed: Record<string, number>;
  /** 홈 배너만 닫은 작품. 평가 대기에는 남는다(NOTI-002 ‘나중에’) */
  bannerHidden: Record<string, number>;
}

const STORAGE_KEY = 'ureka.activity.v1';
const empty = (): ActivityState => ({ watched: {}, ratings: {}, wishes: {}, dismissed: {}, bannerHidden: {} });

function load(): ActivityState {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return empty();
    const parsed = JSON.parse(saved) as Partial<ActivityState>;
    return { ...empty(), ...parsed };
  } catch {
    return empty();
  }
}

export const activityStore = createStore<ActivityState>(() => (typeof window === 'undefined' ? empty() : load()));

activityStore.subscribe((state) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 저장소를 쓸 수 없는 브라우저에서는 이 화면을 여는 동안만 남는다
  }
});

export const toWork = ({ contentId, title, posterUrl, releaseYear }: ContentSummary | ActivityWork): ActivityWork => ({
  contentId,
  title,
  posterUrl,
  releaseYear,
});

export function recordWatch(work: ActivityWork) {
  activityStore.setState(({ watched, dismissed, bannerHidden }) => {
    const rest = { ...dismissed };
    delete rest[work.contentId];
    const shown = { ...bannerHidden };
    delete shown[work.contentId];
    return { watched: { ...watched, [work.contentId]: { ...work, at: Date.now() } }, dismissed: rest, bannerHidden: shown };
  });
}

export function showBanner(contentId: string) {
  activityStore.setState(({ bannerHidden }) => {
    const rest = { ...bannerHidden };
    delete rest[contentId];
    return { bannerHidden: rest };
  });
}

/** 홈 배너에서만 내린다. 평가 탭의 평가 대기에는 그대로 남는다 */
export function hideBanner(contentId: string) {
  activityStore.setState(({ bannerHidden }) => ({ bannerHidden: { ...bannerHidden, [contentId]: Date.now() } }));
}

/** 별점 0은 평가를 지운다 */
export function rate(work: ActivityWork, rating: number, review = '') {
  activityStore.setState(({ ratings }) => {
    const next = { ...ratings };
    if (rating > 0) next[work.contentId] = { ...work, rating, review, at: Date.now() };
    else delete next[work.contentId];
    return { ratings: next };
  });
}

export function toggleWish(work: ActivityWork) {
  const { wishes } = activityStore.getState();
  const next = { ...wishes };
  const added = !next[work.contentId];
  if (added) next[work.contentId] = { ...work, at: Date.now() };
  else delete next[work.contentId];
  activityStore.setState({ wishes: next });
  return added;
}

export function dismissRequest(contentId: string) {
  activityStore.setState(({ dismissed }) => ({ dismissed: { ...dismissed, [contentId]: Date.now() } }));
}

export function restoreRequest(contentId: string) {
  activityStore.setState(({ dismissed }) => {
    const rest = { ...dismissed };
    delete rest[contentId];
    return { dismissed: rest };
  });
}

export function clearActivity() {
  activityStore.setState(empty());
}

const newestFirst = <T extends { at: number }>(records: Record<string, T>) => Object.values(records).sort((a, b) => b.at - a.at);

/** 선택 함수는 저장된 값을 그대로 돌려줘야 한다. 새 배열을 만들면 화면이 끝없이 다시 그려진다 */
export const useActivity = <T>(selector: (state: ActivityState) => T) => useStore(activityStore, selector);

/** 보러 가기를 눌렀고 아직 평가하지 않았으며 닫지 않은 작품. 최근 것부터 */
export function usePendingRequests() {
  const watched = useActivity((state) => state.watched);
  const ratings = useActivity((state) => state.ratings);
  const dismissed = useActivity((state) => state.dismissed);
  return useMemo(
    () => newestFirst(watched).filter((item) => !ratings[item.contentId] && !dismissed[item.contentId]),
    [watched, ratings, dismissed],
  );
}

export function useWatchedList() {
  const records = useActivity((state) => state.watched);
  return useMemo(() => newestFirst(records), [records]);
}

export function useRatedList() {
  const records = useActivity((state) => state.ratings);
  return useMemo(() => newestFirst(records), [records]);
}

export function useWishedList() {
  const records = useActivity((state) => state.wishes);
  return useMemo(() => newestFirst(records), [records]);
}

/** ‘어제 본’, ‘지난주 본’처럼 보러 가기를 누른 때를 말로 바꾼다 */
export function whenLabel(at: number, now = Date.now()) {
  const day = 24 * 60 * 60 * 1000;
  const start = (value: number) => new Date(value).setHours(0, 0, 0, 0);
  const days = Math.round((start(now) - start(at)) / day);
  if (days <= 0) return '오늘 본';
  if (days === 1) return '어제 본';
  if (days < 7) return '이번 주 본';
  if (days < 14) return '지난주 본';
  return `${Math.floor(days / 7)}주 전 본`;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Figma 날짜 꼴 2026/10/28 */
export function dateLabel(at: number) {
  const date = new Date(at);
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}`;
}
