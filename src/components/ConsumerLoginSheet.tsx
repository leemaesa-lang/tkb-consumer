import { useEffect, useState, type FormEvent } from 'react';
import { isStagingVariant } from '../services/app-variant';
import BottomSheet from './BottomSheet';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (loginId: string, password: string) => Promise<string | null>;
}

export default function ConsumerLoginSheet({ open, onClose, onSubmit }: Props) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) return;
    setLoginId('');
    setPassword('');
    setError('');
    setSubmitting(false);
  }, [open]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || !loginId.trim() || !password) return;
    setSubmitting(true);
    setError('');
    try {
      const message = await onSubmit(loginId.trim(), password);
      if (message) setError(message);
      else {
        setLoginId('');
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isStagingVariant()) return null;

  return (
    <BottomSheet open={open} onClose={onClose} title="로그인">
      <form className="px-5 pb-6" onSubmit={submit}>
        <label className="block text-[15px] font-bold text-ink" htmlFor="consumer-login-id">아이디</label>
        <input
          id="consumer-login-id"
          value={loginId}
          onChange={(event) => setLoginId(event.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          required
          className="mt-2 h-12 w-full rounded-xl border border-gray-200 px-4 text-[16px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <label className="mt-4 block text-[15px] font-bold text-ink" htmlFor="consumer-login-password">비밀번호</label>
        <input
          id="consumer-login-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          className="mt-2 h-12 w-full rounded-xl border border-gray-200 px-4 text-[16px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        {error ? <p role="alert" className="mt-3 text-[14px] font-bold text-brand">{error}</p> : null}
        <button
          type="submit"
          disabled={submitting || !loginId.trim() || !password}
          className={`mt-5 flex h-[52px] w-full items-center justify-center rounded-xl text-[16px] font-extrabold text-white ${submitting || !loginId.trim() || !password ? 'bg-gray-300' : 'bg-brand'}`}
        >
          {submitting ? '로그인 중' : '로그인'}
        </button>
      </form>
    </BottomSheet>
  );
}
