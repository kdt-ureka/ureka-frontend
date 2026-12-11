import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { TextField } from '@/components/molecules/TextField';
import { Dialog } from '@/components/organisms/Dialog';
import { errorMessage } from '@/features/shared/errors';
import { LoadError } from '@/features/shared/LoadError';
import { passwordSchema, usernameSchema } from '@/features/validation/schemas';
import {
  adminAccountsQuery,
  adminSessionQuery,
  createAdminAccount,
  deleteAdminAccount,
  updateAdminStatus,
  type AdminAccount,
} from './authApi';
import { longDate } from './labels';
import styles from './admin.module.css';

type AccountChange = { action: 'enable' | 'disable' | 'delete'; account: AdminAccount };
const actions = { enable: '활성화', disable: '비활성화', delete: '삭제' };

function CreateAccount({ onClose }: { onClose: () => void }) {
  const client = useQueryClient();
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [validation, setValidation] = useState('');
  const create = useMutation({
    mutationFn: createAdminAccount,
    gcTime: 0,
    onSuccess: () => void client.invalidateQueries({ queryKey: adminAccountsQuery.queryKey }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending) return;
    const id = usernameSchema.safeParse(username.trim());
    const password = temporaryPassword ? passwordSchema.safeParse(temporaryPassword) : null;
    const issue = id.error?.issues[0]?.message ?? password?.error?.issues[0]?.message;
    setValidation(issue ?? '');
    if (!id.success || issue || !name.trim()) return;
    create.mutate({ username: id.data, name: name.trim(), ...(temporaryPassword && { temporaryPassword }) });
  }

  if (create.data) {
    return (
      <div className={styles.form}>
        <p>{create.data.account.username} 계정을 만들었습니다. 임시 비밀번호는 지금 한 번만 확인할 수 있습니다.</p>
        <p>
          <code className={styles.temporaryPassword}>{create.data.temporaryPassword}</code>
        </p>
        <Button onClick={onClose}>확인</Button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <TextField label="관리자 아이디" required autoComplete="off" value={username} onChange={(event) => setUsername(event.target.value)} />
      <TextField label="이름" required maxLength={30} value={name} onChange={(event) => setName(event.target.value)} />
      <TextField
        label="임시 비밀번호"
        type="password"
        autoComplete="new-password"
        helper="비워두면 서버에서 생성합니다."
        value={temporaryPassword}
        onChange={(event) => setTemporaryPassword(event.target.value)}
      />
      {(validation || create.isError) && (
        <p className={styles.error} role="alert">
          {validation || errorMessage(create.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="tertiary" disabled={create.isPending} onClick={onClose}>
          취소
        </Button>
        <Button type="submit" disabled={create.isPending}>
          만들기
        </Button>
      </div>
    </form>
  );
}

function AccountChangeForm({ change, onClose }: { change: AccountChange; onClose: () => void }) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () => {
      if (change.action === 'delete') await deleteAdminAccount(change.account.accountId);
      else await updateAdminStatus(change.account.accountId, change.action === 'enable' ? 'ACTIVE' : 'DISABLED');
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: adminAccountsQuery.queryKey });
      onClose();
    },
  });
  const label = actions[change.action];
  return (
    <div className={styles.form}>
      <p>
        {change.account.username} 계정을 {label}할까요?
      </p>
      {mutation.isError && (
        <p className={styles.error} role="alert">
          {errorMessage(mutation.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="tertiary" disabled={mutation.isPending} onClick={onClose}>
          취소
        </Button>
        <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          {label}
        </Button>
      </div>
    </div>
  );
}

export function AdminAccountsPage() {
  const accounts = useQuery(adminAccountsQuery);
  const session = useQuery(adminSessionQuery);
  const [create, setCreate] = useState(false);
  const [change, setChange] = useState<AccountChange | null>(null);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>관리자 계정</h1>
        <Button onClick={() => setCreate(true)}>관리자 계정 만들기</Button>
      </header>
      {accounts.isPending && <StateView kind="loading" />}
      {accounts.isError && <LoadError error={accounts.error} onRetry={() => void accounts.refetch()} />}
      {accounts.data && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">아이디</th>
                <th scope="col">이름</th>
                <th scope="col">역할</th>
                <th scope="col">상태</th>
                <th scope="col">생성일</th>
                <th scope="col">마지막 로그인</th>
                <th scope="col">계정 관리</th>
              </tr>
            </thead>
            <tbody>
              {accounts.data.map((account) => {
                const action = account.status === 'ACTIVE' ? 'disable' : 'enable';
                const self = account.accountId === session.data?.admin.accountId;
                return (
                  <tr key={account.accountId}>
                    <th scope="row">{account.username}</th>
                    <td>{account.name}</td>
                    <td>{account.role === 'SUPER_ADMIN' ? '슈퍼관리자' : '관리자'}</td>
                    <td>{account.status === 'ACTIVE' ? '활성' : '비활성'}</td>
                    <td>{longDate(account.createdAt)}</td>
                    <td>{account.lastLoginAt ? longDate(account.lastLoginAt) : '로그인 이력 없음'}</td>
                    <td>
                      {self ? (
                        '내 계정'
                      ) : (
                        <div className={styles.actionRow}>
                          <Button size="s" variant="tertiary" onClick={() => setChange({ action, account })}>
                            {actions[action]}
                          </Button>
                          <Button size="s" variant="ghost" onClick={() => setChange({ action: 'delete', account })}>
                            삭제
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {create && (
        <Dialog open title="관리자 계정 만들기" onClose={() => setCreate(false)}>
          <CreateAccount onClose={() => setCreate(false)} />
        </Dialog>
      )}
      {change && (
        <Dialog open title={'관리자 계정 ' + actions[change.action]} onClose={() => setChange(null)}>
          <AccountChangeForm change={change} onClose={() => setChange(null)} />
        </Dialog>
      )}
    </div>
  );
}
