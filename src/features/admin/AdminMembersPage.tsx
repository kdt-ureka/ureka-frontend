import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/atoms/Badge';
import { StatusBadge, type StatusBadgeProps } from '@/components/atoms/StatusBadge';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { adminMembersQuery } from './authApi';
import styles from './AdminMembersPage.module.css';

/** Figma Admin Member Row(6200:2390): 상태는 가입이 끝났는지를 뜻한다(접속 여부 아님) */
const STATUS: Partial<Record<string, { label: string; tone: StatusBadgeProps['tone'] }>> = {
  ACTIVE: { label: '사용 중', tone: 'success' },
  PENDING_SIGNUP: { label: '가입 중', tone: 'neutral' },
  WITHDRAWING: { label: '탈퇴 처리 중', tone: 'warning' },
};

/** 가입 방식: 아이디·구글·네이버 */
const PROVIDER: Partial<Record<string, string>> = { LOCAL: '아이디', GOOGLE: '구글', NAVER: '네이버' };

const KST = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Figma ‘2026.12.09 21:14’ (KST) */
function joinedAt(iso: string) {
  const parts = Object.fromEntries(KST.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]));
  return `${parts.year}.${parts.month}.${parts.day} ${parts.hour}:${parts.minute}`;
}

/**
 * Figma ADMIN-MEMBER-001 · 회원 관리(6200:2746). 보기만 한다(API-AUTH-023).
 * 아이디·닉네임으로 찾고, 전체 회원 수는 검색과 상관없이 보여 준다. 아이디·닉네임이 없으면 ‘-’
 */
export function AdminMembersPage() {
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const members = useQuery(adminMembersQuery(query));

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(draft.trim());
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>회원 관리</h1>
        <p className={styles.lead}>가입한 회원을 찾아볼 수 있어요. 여기서는 보기만 해요.</p>
      </header>
      <div className={styles.toolbar}>
        <form className={styles.search} role="search" onSubmit={search}>
          <input
            className={styles.searchInput}
            type="search"
            aria-label="아이디·닉네임으로 찾기"
            placeholder="아이디·닉네임으로 찾기"
            maxLength={50}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className={styles.searchButton}>
            찾기
          </button>
        </form>
        {members.data && (
          <p className={styles.count}>전체 {members.data.counts.total.toLocaleString('ko-KR')}명 · 이메일은 앞 두 글자만 보여요</p>
        )}
      </div>
      {members.isPending && <StateView kind="loading" />}
      {members.isError && <LoadError error={members.error} onRetry={() => void members.refetch()} />}
      {members.data && (
        <div className={styles.list}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">아이디</th>
                <th scope="col">닉네임</th>
                <th scope="col">이메일</th>
                <th scope="col">가입 방식</th>
                <th scope="col">상태</th>
                <th scope="col">가입한 날</th>
              </tr>
            </thead>
            <tbody>
              {members.data.items.map((member) => {
                const status = STATUS[member.status] ?? { label: member.status, tone: 'neutral' as const };
                return (
                  <tr key={member.userId}>
                    <th scope="row">{member.username ?? '-'}</th>
                    <td>{member.nickname ?? '-'}</td>
                    <td>{member.emailMasked ?? '-'}</td>
                    <td>
                      <Badge tone="neutral">{PROVIDER[member.provider] ?? member.provider}</Badge>
                    </td>
                    <td>
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </td>
                    <td>{joinedAt(member.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {members.data.items.length === 0 && <p className={styles.empty}>{query ? '찾는 회원이 없어요.' : '가입한 회원이 없어요.'}</p>}
        </div>
      )}
    </div>
  );
}
