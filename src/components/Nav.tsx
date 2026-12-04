'use client';

import { useEffect, useRef, useState } from 'react';
import { ACCOUNT_LINKS, Link, PAGES, navigate } from '../router';
import { isActiveOrder, useStore } from '../store';
import { SITE_SETTINGS, type AnnouncementSettings } from '../data';
import { Avatar, Icon } from './ui';

export function Nav({ count, onCart, path }: { count: number; onCart: () => void; path: string }) {
  const { user, orders, logout } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const activeOrders = orders.filter(isActiveOrder).length;

  const [announcement, setAnnouncement] = useState<AnnouncementSettings>(() => ({
    ...SITE_SETTINGS.announcement,
  }));
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return sessionStorage.getItem('reneoo_announcement_dismissed') === '1';
      } catch {}
    }
    return false;
  });

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/settings/announcement`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const val = json.data || json;
        if (val && typeof val === 'object') {
          setAnnouncement((prev) => ({ ...prev, ...val }));
        }
      })
      .catch(() => {});

    const handleSettingsSynced = (e: any) => {
      if (e.detail?.announcement) {
        setAnnouncement((prev) => ({ ...prev, ...e.detail.announcement }));
      }
    };
    window.addEventListener('reneoo:settings-synced', handleSettingsSynced);

    return () => {
      active = false;
      window.removeEventListener('reneoo:settings-synced', handleSettingsSynced);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(window.scrollY > 24);
      setProgress(h > 0 ? window.scrollY / h : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [path]);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [path]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!menu) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false);
    };
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const isActive = (to: string) => (to === '/' ? path === '/' : path.startsWith(to));
  const inAccount = path.startsWith('/account') || path === '/login';
  const signOut = () => {
    setMenu(false);
    setOpen(false);
    logout();
    if (inAccount) navigate('/');
  };
  const first = user?.name.split(' ')[0];

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-2 sm:px-6 pointer-events-none">
        {/* Live Top Announcement Ribbon */}
        {announcement?.enabled && !dismissed && (
          <div
            className={`pointer-events-auto mx-auto mb-2 flex max-w-6xl items-center justify-between gap-3 rounded-full border px-3.5 py-1.5 text-xs transition-all duration-300 backdrop-blur-xl ${
              announcement.theme === 'emerald'
                ? 'border-emerald-500/30 bg-emerald-950/80 text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.18)]'
                : announcement.theme === 'amber'
                ? 'border-amber-500/30 bg-amber-950/80 text-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                : announcement.theme === 'purple'
                ? 'border-purple-500/30 bg-purple-950/80 text-purple-200 shadow-[0_0_24px_rgba(168,85,247,0.18)]'
                : announcement.theme === 'stealth'
                ? 'border-zinc-700/60 bg-zinc-900/90 text-zinc-300 shadow-[0_0_24px_rgba(0,0,0,0.5)]'
                : 'border-sky-500/30 bg-sky-950/80 text-sky-200 shadow-[0_0_24px_rgba(14,165,233,0.18)]'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
              {announcement.badgeText && (
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                    announcement.theme === 'emerald'
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : announcement.theme === 'amber'
                      ? 'bg-amber-500/25 text-amber-300'
                      : announcement.theme === 'purple'
                      ? 'bg-purple-500/25 text-purple-300'
                      : announcement.theme === 'stealth'
                      ? 'bg-zinc-800 text-zinc-200'
                      : 'bg-sky-500/25 text-sky-300'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                  {announcement.badgeText}
                </span>
              )}
              <p className="truncate text-[11.5px] sm:text-[12.5px] font-medium text-white/90">
                {announcement.highlight && announcement.text.includes(announcement.highlight) ? (
                  <>
                    {announcement.text.split(announcement.highlight)[0]}
                    <span className="font-bold text-white underline decoration-sky-400/60 underline-offset-2">
                      {announcement.highlight}
                    </span>
                    {announcement.text.split(announcement.highlight).slice(1).join(announcement.highlight)}
                  </>
                ) : (
                  announcement.text
                )}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {announcement.ctaText && (
                <Link
                  to={announcement.ctaLink || '/products'}
                  className={`hidden sm:inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition hover:scale-105 ${
                    announcement.theme === 'emerald'
                      ? 'bg-emerald-400 text-black hover:bg-emerald-300'
                      : announcement.theme === 'amber'
                      ? 'bg-amber-400 text-black hover:bg-amber-300'
                      : announcement.theme === 'purple'
                      ? 'bg-purple-400 text-black hover:bg-purple-300'
                      : announcement.theme === 'stealth'
                      ? 'bg-white text-black hover:bg-zinc-200'
                      : 'bg-sky-400 text-black hover:bg-sky-300'
                  }`}
                >
                  {announcement.ctaText}
                </Link>
              )}
              {announcement.dismissible !== false && (
                <button
                  onClick={() => {
                    setDismissed(true);
                    try {
                      sessionStorage.setItem('reneoo_announcement_dismissed', '1');
                    } catch {}
                  }}
                  className="grid h-5 w-5 place-items-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  aria-label="Dismiss banner"
                >
                  <Icon name="close" className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        )}

        <div
          className={`pointer-events-auto mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full px-3 pl-5 transition-all duration-500 ${
            scrolled || path !== '/' ? 'glass shadow-[0_8px_40px_rgba(0,0,0,0.5)]' : 'border border-transparent'
          }`}
        >
          <Link to="/" className="flex items-center gap-2.5" aria-label="Reneoo home">
            <span className="relative grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-sky-400 via-indigo-500 to-fuchsia-500 text-[15px] font-bold text-white shadow-[0_0_24px_rgba(99,102,241,0.6)]">
              R
            </span>
            <span className="text-[17px] font-semibold tracking-tight">Reneoo</span>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full p-1 md:flex">
            {PAGES.map((l) => {
              const on = isActive(l.to);
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  aria-current={on ? 'page' : undefined}
                  className={`relative rounded-full px-3 py-2 text-[13px] transition xl:px-4 ${
                    on ? 'bg-white/12 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {l.label}
                  {on && (
                    <span className="absolute -bottom-0.5 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-400 to-fuchsia-500" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <Link
              to="/products"
              className="hidden h-10 w-10 place-items-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white lg:grid"
              aria-label="Search products"
            >
              <Icon name="search" className="h-[18px] w-[18px]" />
            </Link>
            <button
              onClick={onCart}
              className="relative grid h-10 w-10 place-items-center rounded-full text-zinc-200 transition hover:bg-white/10 hover:text-white"
              aria-label="Open bag"
            >
              <Icon name="bag" className="h-[18px] w-[18px]" />
              {count > 0 && (
                <span
                  key={count}
                  className="animate-pop absolute top-1 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-sky-500 px-1 text-[10px] font-semibold text-white"
                >
                  {count}
                </span>
              )}
            </button>
            <Link
              to="/products"
              className="mx-1 hidden rounded-full bg-white px-4 py-2 text-[13px] font-medium text-black transition hover:scale-[1.03] hover:bg-zinc-200 lg:block"
            >
              Shop now
            </Link>

            {/* ---------- My Profile ---------- */}
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setMenu((m) => !m)}
                aria-haspopup="menu"
                aria-expanded={menu}
                aria-label="My Profile"
                className={`flex h-10 items-center gap-2 rounded-full p-1 transition lg:pr-3 ${
                  menu || inAccount ? 'bg-white/12 text-white' : 'text-zinc-200 hover:bg-white/10'
                }`}
              >
                <Avatar name={user?.name} src={user?.avatar} className="h-8 w-8 text-xs" />
                <span className="hidden text-[13px] font-medium lg:block">{user ? first : 'My Profile'}</span>
                <Icon name="chevron" className={`hidden h-3.5 w-3.5 text-zinc-400 transition-transform duration-300 lg:block ${menu ? 'rotate-180' : ''}`} />
              </button>

              {menu && (
                <div
                  role="menu"
                  className="animate-pop absolute top-12 right-0 w-[300px] origin-top-right overflow-hidden rounded-[28px] border border-white/10 bg-zinc-950/95 p-2 shadow-[0_30px_80px_rgba(0,0,0,0.7)] backdrop-blur-3xl"
                >
                  {user ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-white/[.08] to-transparent p-3.5">
                      <Avatar name={user.name} src={user.avatar} className="h-11 w-11 text-sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-zinc-500">{user.email}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-gradient-to-br from-sky-500/15 via-indigo-500/10 to-fuchsia-500/15 p-4">
                      <p className="text-sm font-semibold">Welcome to Reneoo</p>
                      <p className="mt-0.5 text-xs text-zinc-400">Log in to track orders, manage warranties and check out faster.</p>
                      <div className="mt-3 flex gap-2">
                        <Link to="/login" role="menuitem" className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-white text-[13px] font-medium text-black transition hover:scale-[1.02]">
                          <Icon name="login" className="h-4 w-4" /> Log in
                        </Link>
                        <Link to="/login?mode=signup" role="menuitem" className="flex h-10 flex-1 items-center justify-center rounded-full border border-white/15 text-[13px] font-medium text-white transition hover:bg-white/10">
                          Sign up
                        </Link>
                      </div>
                    </div>
                  )}

                  <div className="mt-2 space-y-0.5">
                    {ACCOUNT_LINKS.map((l) => {
                      const on = path === l.to;
                      return (
                        <Link
                          key={l.to}
                          to={l.to}
                          role="menuitem"
                          className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${
                            on ? 'bg-white/10 text-white' : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-sky-300">
                            <Icon name={l.icon} className="h-4 w-4" />
                          </span>
                          <span className="flex-1">
                            <span className="block font-medium">{l.label}</span>
                            <span className="block text-[11px] text-zinc-500">{l.sub}</span>
                          </span>
                          {l.to === '/account/orders' && user && activeOrders > 0 && (
                            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sky-500 px-1.5 text-[10px] font-semibold text-white">{activeOrders}</span>
                          )}
                        </Link>
                      );
                    })}
                  </div>

                  <div className="my-2 h-px bg-white/[.06]" />

                  {user ? (
                    <button
                      onClick={signOut}
                      role="menuitem"
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-zinc-300 transition hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5">
                        <Icon name="logout" className="h-4 w-4" />
                      </span>
                      Log out
                    </button>
                  ) : (
                    <Link to="/login" role="menuitem" className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5">
                        <Icon name="login" className="h-4 w-4" />
                      </span>
                      Log in
                    </Link>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => setOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full text-zinc-200 hover:bg-white/10 md:hidden"
              aria-label="Open menu"
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500"
          style={{ transform: `scaleX(${progress})` }}
        />
      </header>

      {/* mobile menu */}
      <div
        className={`fixed inset-0 z-[60] bg-black/85 backdrop-blur-2xl transition-all duration-500 md:hidden ${
          open ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        <div className="flex h-full flex-col overflow-y-auto px-6 pt-6 pb-10">
          <div className="flex items-center justify-between">
            <span className="text-lg font-semibold">Reneoo</span>
            <button
              onClick={() => setOpen(false)}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/10"
              aria-label="Close menu"
            >
              <Icon name="close" />
            </button>
          </div>
          <div className="mt-10 flex flex-col">
            {PAGES.map((l, i) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between text-3xl font-semibold tracking-tight ${
                  isActive(l.to) ? 'text-white' : 'text-zinc-500'
                }`}
                style={{
                  transform: open ? 'none' : 'translateY(20px)',
                  opacity: open ? 1 : 0,
                  transition: `all .6s cubic-bezier(.2,.8,.2,1) ${120 + i * 70}ms`,
                  padding: '10px 0',
                }}
              >
                {l.label}
                {isActive(l.to) && <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-sky-400 to-fuchsia-500" />}
              </Link>
            ))}
          </div>

          <div
            className="mt-8 rounded-3xl border border-white/10 bg-white/[.04] p-4"
            style={{
              transform: open ? 'none' : 'translateY(20px)',
              opacity: open ? 1 : 0,
              transition: 'all .6s cubic-bezier(.2,.8,.2,1) 420ms',
            }}
          >
            <div className="flex items-center gap-3">
              <Avatar name={user?.name} src={user?.avatar} className="h-11 w-11 text-sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user ? user.name : 'My Profile'}</p>
                <p className="truncate text-xs text-zinc-500">{user ? user.email : 'Log in to track orders & warranties'}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {ACCOUNT_LINKS.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className={`relative flex flex-col items-center gap-2 rounded-2xl py-3 text-center text-[11px] leading-tight ${
                    path === l.to ? 'bg-white text-black' : 'bg-white/5 text-zinc-300'
                  }`}
                >
                  <Icon name={l.icon} className="h-5 w-5" />
                  {l.label}
                  {l.to === '/account/orders' && user && activeOrders > 0 && (
                    <span className="absolute top-2 right-2 grid h-4 min-w-4 place-items-center rounded-full bg-sky-500 px-1 text-[9px] font-semibold text-white">{activeOrders}</span>
                  )}
                </Link>
              ))}
            </div>
            {user ? (
              <button onClick={signOut} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/10 text-sm text-rose-300">
                <Icon name="logout" className="h-4 w-4" /> Log out
              </button>
            ) : (
              <Link to="/login" onClick={() => setOpen(false)} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-medium text-black">
                <Icon name="login" className="h-4 w-4" /> Log in / Sign up
              </Link>
            )}
          </div>
          <p className="mt-6 text-sm text-zinc-500">Premium tech. Raw prices.</p>
        </div>
      </div>
    </>
  );
}
