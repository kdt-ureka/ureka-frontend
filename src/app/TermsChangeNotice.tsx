import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Dialog } from '@/components/organisms/Dialog';
import { termChangesQuery } from '@/features/auth/api';
import forms from '@/features/shared/forms.module.css';

const SEEN_KEY = 'ureka.termsSeenAt';

function readSeen() {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
}

function writeSeen(value: string) {
  try {
    localStorage.setItem(SEEN_KEY, value);
  } catch {
    // 저장이 막힌 브라우저에서는 다음 방문에 다시 안내한다
  }
}

/** 변경을 알리기만 한다. 재동의는 받지 않는다. 처음 쓰는 브라우저는 기준 시각만 남기고 지난 변경은 띄우지 않는다 */
export function TermsChangeNotice() {
  const [seenAt, setSeenAt] = useState(() => {
    const seen = readSeen();
    if (seen) return seen;
    const now = new Date().toISOString();
    writeSeen(now);
    return null;
  });
  const changes = useQuery({ ...termChangesQuery(seenAt ?? ''), enabled: Boolean(seenAt) });
  // 서버가 기준 시각을 포함해 돌려줘도 같은 안내가 반복되지 않게 한다
  const items = (changes.data ?? []).filter((item) => new Date(item.changedAt) > new Date(seenAt ?? 0));
  if (items.length === 0) return null;

  const confirm = () => {
    const latest = items
      .map((item) => item.changedAt)
      .sort()
      .at(-1) as string;
    writeSeen(latest);
    setSeenAt(latest);
  };

  return (
    <Dialog open title="약관이 변경되었어요" onClose={confirm}>
      <ul>
        {items.map((item) => (
          <li key={`${item.termId}-${item.version}`}>{`${item.title} ${item.version}`}</li>
        ))}
      </ul>
      <p className={forms.hint}>변경된 내용은 마이페이지의 약관 보기에서 확인할 수 있어요.</p>
      <Button onClick={confirm}>확인</Button>
    </Dialog>
  );
}
