import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { logout, signIn } from '@/app/api/session';
import { Button } from '@/components/atoms/Button';
import { TextField } from '@/components/molecules/TextField';
import { errorMessage } from '@/features/shared/errors';
import { adminLogin, adminSessionQuery, changeAdminPassword } from './authApi';
import styles from './admin.module.css';

export function AdminLoginPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { accessToken, admin, passwordChangeRequired } = await adminLogin(username.trim(), password);
      queryClient.clear();
      signIn(accessToken);
      queryClient.setQueryData(adminSessionQuery.queryKey, { admin, passwordChangeRequired });
      void navigate(passwordChangeRequired ? '/admin/password' : '/admin/alerts', { replace: true });
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <main className={styles.authPage}>
      <form className={styles.card + ' ' + styles.form + ' ' + styles.authForm} onSubmit={(event) => void submit(event)}>
        <h1 className={styles.title}>관리자 로그인</h1>
        <TextField
          label="관리자 아이디"
          autoComplete="username"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <TextField
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          로그인
        </Button>
        <Link to="/">홈으로</Link>
      </form>
    </main>
  );
}

export function AdminPasswordPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmation) {
      setError('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await changeAdminPassword(password);
      await queryClient.invalidateQueries({ queryKey: adminSessionQuery.queryKey });
      void navigate('/admin/alerts', { replace: true });
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  async function leave() {
    setBusy(true);
    await logout();
    void navigate('/admin/login', { replace: true });
  }

  return (
    <main className={styles.authPage}>
      <form className={styles.card + ' ' + styles.form + ' ' + styles.authForm} onSubmit={(event) => void submit(event)}>
        <h1 className={styles.title}>임시 비밀번호 변경</h1>
        <p className={styles.hint}>영문·숫자·특수문자 중 두 종류 이상을 조합해 10~64자로 입력해 주세요.</p>
        <TextField
          label="새 비밀번호"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={64}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label="새 비밀번호 확인"
          type="password"
          autoComplete="new-password"
          required
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          비밀번호 변경
        </Button>
        <Button variant="tertiary" disabled={busy} onClick={() => void leave()}>
          로그아웃
        </Button>
      </form>
    </main>
  );
}
