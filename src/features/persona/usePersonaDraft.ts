import { useSyncExternalStore } from "react";

// 온보딩 중 선택값. API 연결 전까지 메모리에만 둔다(저장 API는 재협의 중)
export type PersonaDraft = { otts: string[]; genres: string[]; eras: string[]; name: string };

let draft: PersonaDraft = { otts: [], genres: [], eras: [], name: "" };
const listeners = new Set<() => void>();

export function setDraft(patch: Partial<PersonaDraft>) {
  draft = { ...draft, ...patch };
  listeners.forEach((l) => l());
}

export function usePersonaDraft() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => draft,
  );
}

export function toggle(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}
