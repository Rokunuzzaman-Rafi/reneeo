'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Link, navigate } from '../router';
import { DEMO, useStore } from '../store';
import { Field, Icon, inputCls } from '../components/ui';

const BENEFITS = [
  { i: 'truck', t: 'Track every order live', s: 'From inspection to your doorstep' },
  { i: 'shield', t: 'Warranty & Care+ in one place', s: 'Claims and coverage, two taps away' },
  { i: 'zap', t: 'Faster checkout', s: 'Saved addresses and payment preferences' },
  { i: 'crown', t: 'Earn reward points', s: 'Tiers from Bronze to Platinum' },
];

export function LoginPage({ next, initialMode = 'login' }: { next?: string; initialMode?: 'login' | 'signup' }) {
  const { user, login, signup } = useStore();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [f, setF] = useState({ name: '', email: '', phone: '', pw: '', pw2: '', terms: false, remember: true });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const dest = next && next.startsWith('/') ? next : '/account';

  useEffect(() => {
    if (user) navigate(dest);
  }, [user, dest]);

  const run = (fn: () => string | null) => {
    setErr('');
    setForgot(false);
    setBusy(true);
    window.setTimeout(() => {
      const e = fn();
      setBusy(false);
      if (e) setErr(e);
    }, 650);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'login') return run(() => login(f.email, f.pw));
    if (f.pw !== f.pw2) return setErr('Passwords do not match.');
    if (!f.terms) return setErr('Please accept the terms to continue.');
    run(() => signup({ name: f.name, email: f.email, phone: f.phone, pw: f.pw }));
  };

  const demo = () => {
    setMode('login');
    setF((x) => ({ ...x, email: DEMO.email, pw: DEMO.pw }));
    run(() => login(DEMO.email, DEMO.pw));
  };

  const switchMode = (m: 'login' | 'signup') => {
    setMode(m);
    setErr('');
    setForgot(false);
  };

  return (
    <div className="page-in relative overflow-hidden px-5 pt-28 pb-24 sm:pt-32">
      <div className="pointer-events-none absolute inset-0">
        <div className="animate-drift absolute -top-32 left-[15%] h-[460px] w-[460px] rounded-full bg-sky-500/20 blur-[130px]" />
        <div className="animate-drift absolute top-40 right-[10%] h-[420px] w-[420px] rounded-full bg-fuchsia-600/20 blur-[130px]" style={{ animationDelay: '-6s' }} />
      </div>

      <div className="relative mx-auto grid max-w-5xl overflow-hidden rounded-[40px] border border-white/10 bg-white/[.03] shadow-[0_40px_120px_rgba(0,0,0,0.5)] lg:grid-cols-[0.95fr_1.05fr]">
        {/* brand panel */}
        <aside
          className="relative hidden flex-col justify-between overflow-hidden p-10 lg:flex"
          style={{
            background:
              'radial-gradient(70% 70% at 10% 0%, rgba(56,189,248,.35), transparent 60%), radial-gradient(60% 60% at 100% 100%, rgba(217,70,239,.3), transparent 60%), #08080f',
          }}
        >
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-gradient-to-br from-sky-400 via-indigo-500 to-fuchsia-500 text-base font-bold">R</span>
              <span className="text-lg font-semibold">Reneoo</span>
            </Link>
            <h2 className="mt-12 text-4xl leading-tight font-semibold tracking-tight">
              Your tech,
              <br />
              <span className="text-gradient">your way.</span>
            </h2>
            <p className="mt-3 text-zinc-400">One account for orders, repairs, trade-ins and protection plans.</p>
          </div>
          <ul className="my-10 space-y-5">
            {BENEFITS.map((b) => (
              <li key={b.t} className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-sky-300">
                  <Icon name={b.i} className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium">{b.t}</p>
                  <p className="text-xs text-zinc-500">{b.s}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="rounded-2xl bg-black/30 p-4 ring-1 ring-white/10">
            <p className="text-sm text-zinc-300">“Tracking my MacBook delivery live was a nice touch — it felt like a proper premium store.”</p>
            <p className="mt-2 text-xs text-zinc-500">— Nusrat J., Chattogram</p>
          </div>
        </aside>

        {/* form */}
        <section className="p-6 sm:p-10">
          <div className="relative grid grid-cols-2 rounded-full bg-black/40 p-1 ring-1 ring-white/10">
            <span
              className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-white transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={{ transform: mode === 'signup' ? 'translateX(100%)' : 'none' }}
            />
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`relative z-10 h-10 rounded-full text-sm font-medium transition-colors ${mode === m ? 'text-black' : 'text-zinc-400 hover:text-white'}`}
              >
                {m === 'login' ? 'Log in' : 'Create account'}
              </button>
            ))}
          </div>

          <div key={mode} className="animate-pop">
            <h1 className="mt-8 text-3xl font-semibold tracking-tight">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {mode === 'login' ? 'Log in to your Reneoo account to continue.' : 'Join 30,000+ smart buyers. It takes under a minute.'}
            </p>

            <form onSubmit={submit} className="mt-7 space-y-3.5">
              {mode === 'signup' && (
                <Field label="Full name">
                  <input required autoComplete="name" className={inputCls} placeholder="Ayesha Rahman" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                </Field>
              )}
              <Field label="Email">
                <input required type="email" autoComplete="email" className={inputCls} placeholder="you@email.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
              </Field>
              {mode === 'signup' && (
                <Field label="Phone" hint="Orders placed as a guest with this number will be linked automatically.">
                  <input required type="tel" autoComplete="tel" className={inputCls} placeholder="01XXXXXXXXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
                </Field>
              )}
              <Field label="Password">
                <div className="relative">
                  <input
                    required
                    type={show ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'signup' ? 6 : undefined}
                    className={`${inputCls} pr-12`}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                    value={f.pw}
                    onChange={(e) => setF({ ...f, pw: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-zinc-500 transition hover:bg-white/10 hover:text-white"
                  >
                    <Icon name={show ? 'eye-off' : 'eye'} className="h-4 w-4" />
                  </button>
                </div>
              </Field>
              {mode === 'signup' && (
                <Field label="Confirm password">
                  <input required type={show ? 'text' : 'password'} autoComplete="new-password" className={inputCls} placeholder="Repeat your password" value={f.pw2} onChange={(e) => setF({ ...f, pw2: e.target.value })} />
                </Field>
              )}

              {mode === 'login' ? (
                <div className="flex items-center justify-between pt-1 text-sm">
                  <label className="flex items-center gap-2 text-zinc-400">
                    <input type="checkbox" className="accent-sky-500" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} />
                    Remember me
                  </label>
                  <button type="button" onClick={() => setForgot(true)} className="text-sky-400 transition hover:text-sky-300">
                    Forgot password?
                  </button>
                </div>
              ) : (
                <label className="flex items-start gap-2.5 pt-1 text-xs text-zinc-400">
                  <input type="checkbox" className="mt-0.5 accent-sky-500" checked={f.terms} onChange={(e) => setF({ ...f, terms: e.target.checked })} />
                  I agree to Reneoo’s Terms of Service and Privacy Policy.
                </label>
              )}

              {err && <p className="animate-pop rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300 ring-1 ring-rose-500/20">{err}</p>}
              {forgot && (
                <p className="animate-pop rounded-2xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300 ring-1 ring-emerald-400/20">
                  If an account exists for {f.email || 'that email'}, a reset link is on its way.
                </p>
              )}

              <button
                disabled={busy}
                className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-white py-4 text-[15px] font-medium text-black transition hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(255,255,255,0.25)] disabled:opacity-70 disabled:hover:scale-100"
              >
                {busy ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-black/20 border-t-black" />
                ) : (
                  <>
                    {mode === 'login' ? 'Log in' : 'Create account'} <Icon name="arrow" className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3 text-xs text-zinc-600">
              <span className="h-px flex-1 bg-white/10" />
              or
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <button
              type="button"
              onClick={demo}
              disabled={busy}
              className="glass flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-medium transition hover:bg-white/10 disabled:opacity-60"
            >
              <Icon name="sparkle" className="h-4 w-4 text-sky-300" /> Try the demo account
            </button>
            <p className="mt-2 text-center text-[11px] text-zinc-600">
              {DEMO.email} · {DEMO.pw}
            </p>

            <p className="mt-6 text-center text-xs text-zinc-500">
              {mode === 'login' ? (
                <>
                  New to Reneoo?{' '}
                  <button type="button" onClick={() => switchMode('signup')} className="text-sky-400 hover:text-sky-300">
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button type="button" onClick={() => switchMode('login')} className="text-sky-400 hover:text-sky-300">
                    Log in
                  </button>
                </>
              )}
            </p>
          </div>
        </section>
      </div>
      <p className="relative mx-auto mt-6 max-w-5xl text-center text-[11px] text-zinc-600">
        Demo accounts are stored only in this browser. Connect a backend before going live.
      </p>
    </div>
  );
}
