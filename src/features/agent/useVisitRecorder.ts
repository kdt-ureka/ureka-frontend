import { useEffect, useRef } from 'react';
import { matchPath, useLocation, useNavigationType } from 'react-router-dom';
import { recordContentOpen, recordPersonClick, recordSearch } from './visit';

/**
 * 화면 이동으로 방문 기록을 남긴다. 뒤로·앞으로 가기(POP)로 돌아온 화면은 새로 연 것으로 세지 않는다.
 * 진입 경로는 바로 앞 화면으로 정한다: 검색 결과 → SEARCH, 인물 화면 → PERSON(그 인물), 그 밖 → OTHER
 */
export function useVisitRecorder() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef<string | null>(null);
  const handledKey = useRef<string | null>(null);

  useEffect(() => {
    // 개발 모드에서 효과가 두 번 돌아도 한 화면은 한 번만 센다
    if (handledKey.current === location.key) return;
    handledKey.current = location.key;
    const from = previous.current;
    previous.current = location.pathname;
    if (navigationType === 'POP') return;
    const fromSearch = from === '/search/results';
    const fromPerson = from ? matchPath('/people/:personId', from) : null;

    const content = matchPath('/contents/:contentId', location.pathname);
    if (content?.params.contentId) {
      const contentId = decodeURIComponent(content.params.contentId);
      if (fromPerson?.params.personId)
        recordContentOpen(contentId, { source: 'PERSON', personId: decodeURIComponent(fromPerson.params.personId) });
      else recordContentOpen(contentId, { source: fromSearch ? 'SEARCH' : 'OTHER' });
      return;
    }
    const person = matchPath('/people/:personId', location.pathname);
    if (person?.params.personId && fromSearch) {
      recordPersonClick(decodeURIComponent(person.params.personId));
      return;
    }
    // 검색할 때마다(같은 검색어로 다시 검색해도) 한 번씩 센다
    if (location.pathname === '/search/results' && new URLSearchParams(location.search).get('q')) recordSearch();
  }, [location.key, location.pathname, location.search, navigationType]);
}
