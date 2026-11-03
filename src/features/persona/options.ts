// 온보딩 선택지. 장르 칩 ↔ TMDB 장르 대응은 RAG 설계 3절(결정 10/21)
export const OTTS = [
  { id: "netflix", label: "넷플릭스" },
  { id: "tving", label: "티빙" },
  { id: "watcha", label: "왓챠" },
  { id: "wavve", label: "웨이브" },
  { id: "disney_plus", label: "디즈니+" },
] as const;

export const GENRES = [
  "액션·어드벤처", "SF·판타지", "범죄·미스터리·스릴러", "코미디", "멜로·로맨스", "드라마",
  "사극·시대물", "공포", "다큐멘터리", "애니메이션", "시사·교양", "예능·공연",
] as const;

export const ERAS = [
  { id: "2020s", label: "2020년대" },
  { id: "2010s", label: "2010년대" },
  { id: "2000s", label: "2000년대" },
  { id: "1990s", label: "1990년대" },
  { id: "any", label: "상관없음" },
] as const;
