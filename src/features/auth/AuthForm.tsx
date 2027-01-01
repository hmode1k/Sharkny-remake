'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import { getApi } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/layout/Logo';
import { authStrings as s, usernameRule } from './strings';

const loginSchema = z.object({ identifier: z.string().trim().min(1, 'Enter your email or username'), password: z.string().min(1, 'Enter your password') });
const signupSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  username: z.string().trim().toLowerCase().regex(usernameRule, '3-20 characters: letters, numbers, underscore'),
  password: z.string().min(8, 'At least 8 characters'),
});

function PasswordInput({ label, error, value, onChange, right }: { label: string; error?: string; value: string; onChange: (v: string) => void; right?: React.ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      {right && <div className="-mb-6 flex justify-end text-[13px] font-semibold">{right}</div>}
      <div className="relative">
        <Input label={label} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} error={error} autoComplete={label === 'Password' ? 'current-password' : 'new-password'} />
        <button type="button" onClick={() => setShow((x) => !x)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1 top-[29px] inline-flex size-10 items-center justify-center text-muted hover:text-text">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const qc = useQueryClient();
  const isLogin = mode === 'login';
  const [f, setF] = useState({ identifier: '', email: '', username: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [nameState, setNameState] = useState<'idle' | 'ok' | 'taken'>('idle');
  const set = (k: keyof typeof f) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setErrors((x) => ({ ...x, [k]: '' })); };

  const done = async (to: string) => { await qc.invalidateQueries(); router.push(to); };
  const submit = useMutation({
    mutationFn: async () => {
      if (isLogin) await getApi().signIn({ identifier: f.identifier.trim(), password: f.password });
      else await getApi().signUp({ email: f.email.trim(), password: f.password, username: f.username.trim().toLowerCase() });
    },
    onSuccess: () => done(isLogin ? '/' : '/onboarding'),
    onError: (e) => setFormError(e instanceof Error ? e.message : 'Something went wrong. Try again.'),
  });
  const provider = useMutation({
    mutationFn: (p: 'google' | 'discord') => getApi().signInWithProvider(p),
    onSuccess: () => done('/'),
  });

  const checkName = async () => {
    const u = f.username.trim().toLowerCase();
    if (!usernameRule.test(u)) return setNameState('idle');
    const { available } = await getApi().checkUsername(u);
    setNameState(available ? 'ok' : 'taken');
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const r = isLogin ? loginSchema.safeParse(f) : signupSchema.safeParse(f);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    if (!isLogin && nameState === 'taken') return setErrors({ username: 'That username is taken' });
    setErrors({});
    submit.mutate();
  };
  const usernameHint = nameState === 'ok' ? 'Available' : undefined;
  const usernameErr = errors.username ?? (nameState === 'taken' ? 'That username is taken' : undefined);

  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-surface-1 p-12 md:flex md:flex-col" style={{ backgroundImage: 'radial-gradient(60% 50% at 15% 0%, rgba(255,107,44,.16), transparent)' }}>
        <Logo />
        <div className="mt-auto mb-auto">
          <h2 className="max-w-[520px] font-display text-[44px] font-bold leading-[1.1]">{s.headline}</h2>
          <p className="mt-5 max-w-[420px] text-lg text-muted">{s.sub}</p>
          <div aria-hidden className="mt-10 grid max-w-[480px] grid-cols-5 gap-3">
            {Array.from({ length: 10 }, (_, i) => <div key={i} className={`aspect-[2/3] rounded-xl border border-line bg-surface-2 ${i % 2 ? 'translate-y-4' : ''}`} />)}
          </div>
        </div>
      </aside>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 md:hidden"><Logo /></div>
          <h1 className="font-display text-[30px] font-bold">{isLogin ? s.loginTitle : s.signupTitle}</h1>
          <p className="mt-2 text-muted">{isLogin ? s.loginSub : s.signupSub}</p>
          <div role="tablist" className="mt-6 grid grid-cols-2 rounded-card border border-line bg-surface-1 p-1 text-center font-semibold">
            <Link role="tab" aria-selected={isLogin} href="/login" className={`flex min-h-11 items-center justify-center rounded-lg ${isLogin ? 'bg-surface-3' : 'text-muted'}`}>Log in</Link>
            <Link role="tab" aria-selected={!isLogin} href="/signup" className={`flex min-h-11 items-center justify-center rounded-lg ${!isLogin ? 'bg-surface-3' : 'text-muted'}`}>Sign up</Link>
          </div>
          <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-5">
            {isLogin ? (
              <Input label="Email or username" value={f.identifier} onChange={(e) => set('identifier')(e.target.value)} error={errors.identifier} autoComplete="username" placeholder="you@email.com" />
            ) : (
              <>
                <Input label="Email" type="email" value={f.email} onChange={(e) => set('email')(e.target.value)} error={errors.email} autoComplete="email" placeholder="you@email.com" />
                <Input label="Username" value={f.username} onChange={(e) => { set('username')(e.target.value); setNameState('idle'); }} onBlur={checkName} error={usernameErr} hint={usernameHint ?? 'Your public @handle'} autoComplete="username" placeholder="yazan" />
              </>
            )}
            <PasswordInput label="Password" value={f.password} onChange={set('password')} error={errors.password}
              right={isLogin ? <Link href="/login" className="text-accent">Forgot?</Link> : undefined} />
            {formError && <p role="alert" className="rounded-btn border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{formError}</p>}
            <Button type="submit" variant="primary" disabled={submit.isPending} className="min-h-12 w-full text-base">
              {submit.isPending ? 'Please wait...' : isLogin ? 'Log in' : 'Create account'}
            </Button>
          </form>
          <div className="my-6 flex items-center gap-4 text-sm text-muted"><span className="h-px flex-1 bg-line" />or continue with<span className="h-px flex-1 bg-line" /></div>
          <div className="grid grid-cols-2 gap-3">
            <Button onClick={() => provider.mutate('google')} disabled={provider.isPending} className="min-h-12">Google</Button>
            <Button onClick={() => provider.mutate('discord')} disabled={provider.isPending} className="min-h-12">Discord</Button>
          </div>
          <p className="mt-6 text-center text-sm text-muted">
            {isLogin ? <>New here? <Link href="/signup" className="text-text underline">Create an account</Link></> : <>Already have an account? <Link href="/login" className="text-text underline">Log in</Link></>}
          </p>
          {!isLogin && <p className="mt-3 text-center text-xs text-muted">By signing up you agree to the Terms and Privacy Policy.</p>}
        </div>
      </main>
    </div>
  );
}
