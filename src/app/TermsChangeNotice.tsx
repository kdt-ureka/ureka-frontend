import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Dialog } from '@/components/organisms/Dialog';
import { termChangesQuery } from '@/features/auth/api';
import { TERMS_BASELINE, readTermsSeen, writeTermsSeen } from '@/features/auth/termsSeen';
import forms from '@/features/shared/forms.module.css';

/** 변경을 알리기만 한다. 재동의는 받지 않는다. 기록이 없는 브라우저는 기준일(TERMS_BASELINE)부터 본다 */
export function TermsChangeNotice() {
  const [seenAt, setSeenAt] = useState(() => readTermsSeen() ?? TERMS_BASELINE);
  const changes = useQuery({ ...termChangesQuery(seenAt) });
  // 서버가 기준 시각을 포함해 돌려줘도 같은 안내가 반복되지 않게 한다
  const items = (changes.data ?? []).filter((item) => new Date(item.changedAt) > new Date(seenAt));
  if (items.length === 0) return null;

  const confirm = () => {
    const latest = items
      .map((item) => item.changedAt)
      .sort()
      .at(-1) as string;
    writeTermsSeen(latest);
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
