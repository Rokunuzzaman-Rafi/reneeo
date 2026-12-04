'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AUTHORS,
  CATEGORIES,
  POSTS,
  featuredPost,
  fmtPostDate,
  searchPosts,
  sortedPosts,
  mapBackendArticleToPost,
  type Category,
  type Post,
} from '../blog';
import { Link } from '../router';
import { Cover } from '../components/Cover';
import { Avatar, Icon, Reveal } from '../components/ui';

const MONTH = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/* ------------------------------------------------------------------ pieces */
function Meta({ p, className = '' }: { p: Post; className?: string }) {
  const a = AUTHORS[p.author];
  return (
    <p className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500 ${className}`}>
      <span className="text-zinc-300">{a.name}</span>
      <span className="h-1 w-1 rounded-full bg-zinc-700" />
      <span>{fmtPostDate(p.date)}</span>
      <span className="h-1 w-1 rounded-full bg-zinc-700" />
      <span className="flex items-center gap-1">
        <Icon name="clock" className="h-3 w-3" /> {p.read} min
      </span>
    </p>
  );
}

function CatTag({ cat }: { cat: Category }) {
  return (
    <span className="rounded-full border border-white/12 px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-zinc-300 uppercase">
      {cat}
    </span>
  );
}

function PostRow({ p, i }: { p: Post; i: number }) {
  return (
    <Reveal delay={(i % 2) * 90}>
      <Link to={`/blog/${p.slug}`} className="group block">
        <article className="grid gap-5 border-t border-white/10 pt-6 transition-colors duration-500 group-hover:border-white/25 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] sm:gap-7">
          <div className="order-2 sm:order-1">
            <div className="flex items-center gap-3">
              <CatTag cat={p.cat} />
              <span className="font-display text-2xl text-white/25 transition-colors group-hover:text-sky-300/60">
                {p.art.num}
              </span>
            </div>
            <h3 className="font-display mt-4 text-3xl leading-[1.1] text-white transition-colors duration-500 group-hover:text-sky-200 sm:text-[2.1rem]">
              {p.title}
            </h3>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-zinc-400">{p.standfirst}</p>
            <Meta p={p} className="mt-5" />
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-white">
              <span className="link-sweep">Read the story</span>
              <Icon name="arrow" className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1.5" />
            </span>
          </div>
          <div className="order-1 sm:order-2">
            {p.coverImageUrl ? (
              <div className="h-52 w-full sm:h-full sm:min-h-[15rem] rounded-[24px] overflow-hidden border border-white/12 relative bg-zinc-900 shadow-md">
                <img
                  src={p.coverImageUrl}
                  alt={p.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
              </div>
            ) : (
              <Cover
                kind={p.art.kind}
                tone={p.art.tone}
                a={p.art.a}
                b={p.art.b}
                num={p.art.num}
                className="h-52 w-full sm:h-full sm:min-h-[15rem]"
              />
            )}
          </div>
        </article>
      </Link>
    </Reveal>
  );
}

function Featured({ p }: { p: Post }) {
  return (
    <Reveal>
      <Link to={`/blog/${p.slug}`} className="group block">
        <article className="relative overflow-hidden rounded-[32px] border border-white/12 bg-white/[.02]">
          <div className="grid lg:grid-cols-[1.08fr_1fr]">
            <div className="relative min-h-[19rem] lg:min-h-[27rem]">
              {p.coverImageUrl ? (
                <div className="absolute inset-0 overflow-hidden bg-zinc-900">
                  <img
                    src={p.coverImageUrl}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none" />
                  <span className="absolute top-5 left-5 rounded-full border border-white/20 bg-black/40 backdrop-blur-md px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-white uppercase">
                    Lead story
                  </span>
                </div>
              ) : (
                <Cover
                  kind={p.art.kind}
                  tone={p.art.tone}
                  a={p.art.a}
                  b={p.art.b}
                  num={p.art.num}
                  label="Lead story"
                  tall
                  className="absolute inset-0 rounded-none"
                />
              )}
            </div>
            <div className="relative flex flex-col justify-center p-7 sm:p-10 lg:p-12">
              <div className="flex items-center gap-3">
                <CatTag cat={p.cat} />
                <span className="text-[10px] tracking-[0.2em] text-zinc-600 uppercase">Issue 04</span>
              </div>
              <h2 className="font-display mt-5 text-[2.4rem] leading-[1.02] text-white transition-colors duration-500 group-hover:text-sky-100 sm:text-6xl">
                {p.title}
              </h2>
              <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-zinc-400">{p.standfirst}</p>
              <Meta p={p} className="mt-7" />
              <span className="mt-8 inline-flex w-fit items-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition-all duration-500 group-hover:gap-4 group-hover:shadow-[0_0_40px_rgba(255,255,255,.28)]">
                Read the story <Icon name="arrow" className="h-4 w-4" />
              </span>
            </div>
          </div>
        </article>
      </Link>
    </Reveal>
  );
}

/* ------------------------------------------------------------------- page */
export function BlogPage({ query }: { query: URLSearchParams }) {
  const [cat, setCat] = useState<'All' | Category>(() => {
    const c = query.get('cat');
    return c && (CATEGORIES as string[]).includes(c) ? (c as Category) : 'All';
  });
  const [q, setQ] = useState(query.get('q') ?? '');
  const [picks, setPicks] = useState(0);
  const rail = useRef<HTMLDivElement>(null);

  const [allPosts, setAllPosts] = useState<Post[]>(() => [...POSTS]);

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/blog?published=true`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const list = json?.data || json;
        if (Array.isArray(list) && list.length > 0) {
          const liveList = list.map(mapBackendArticleToPost);
          const liveSlugs = new Set(liveList.map((x) => x.slug));
          const merged = [...liveList, ...POSTS.filter((p) => !liveSlugs.has(p.slug))];
          setAllPosts(merged);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const sorted = useMemo(() => [...allPosts].sort((a, b) => b.date.localeCompare(a.date)), [allPosts]);
  const feat = useMemo(() => allPosts.find((p) => p.featured) ?? sorted[0] ?? POSTS[0], [allPosts, sorted]);
  const list = useMemo(() => {
    const base = cat === 'All' ? sorted : sorted.filter((p) => p.cat === cat);
    const searched = q.trim()
      ? base.filter((p) => {
          const hay = `${p.title} ${p.standfirst} ${p.tags.join(' ')}`.toLowerCase();
          return hay.includes(q.toLowerCase().trim());
        })
      : base;
    return searched.filter((p) => p.slug !== feat?.slug || !!q.trim() || cat !== 'All');
  }, [cat, q, feat?.slug, sorted]);

  const editors = useMemo(() => sorted.filter((p) => p.slug !== feat?.slug).slice(0, 6), [feat?.slug, sorted]);
  const scrollRail = (dir: number) => {
    rail.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
    setPicks((n) => Math.max(0, Math.min(editors.length - 3, n + dir)));
  };

  const counts = (c: Category) => allPosts.filter((p) => p.cat === c).length;

  return (
    <div className="page-in">
      {/* -------------------------------------------------- masthead */}
      <header className="rules relative overflow-hidden border-b border-white/10 px-5 pt-28 pb-14 sm:pt-36">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(70% 60% at 12% 0%, rgba(56,189,248,.18), transparent 60%), radial-gradient(55% 55% at 92% 8%, rgba(217,70,239,.14), transparent 62%)',
          }}
        />
        <div className="grain pointer-events-none absolute inset-0" />

        <div className="relative mx-auto max-w-7xl">
          <nav className="mb-10 flex items-center gap-2 text-xs text-zinc-500">
            <Link to="/" className="transition hover:text-white">Home</Link>
            <span>/</span>
            <span className="text-zinc-300">Journal</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-4 text-[10px] tracking-[0.28em] text-zinc-500 uppercase">
                <span>Dhaka · Bangladesh</span>
                <span className="hidden h-px w-16 bg-white/20 sm:block" />
                <span>{MONTH}</span>
                <span className="hidden h-px w-16 bg-white/20 sm:block" />
                <span>{POSTS.length} stories</span>
              </div>
              <h1 className="font-display mt-5 text-[3.6rem] leading-[0.92] tracking-[-0.01em] text-white sm:text-8xl lg:text-[7.5rem]">
                The Reneoo
                <br />
                <span className="text-sky-200 italic">Journal</span>
              </h1>
            </div>
            <div className="lg:pb-4">
              <p className="max-w-sm text-[17px] leading-relaxed text-zinc-400">
                Field notes from the inspection bench: what refurbished actually means, what devices are
                worth in Dhaka this month, and how not to get burned.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {['Buying Guides', 'Lab Notes', 'Pricing'].map((c) => (
                  <Link
                    key={c}
                    to={`/blog?cat=${encodeURIComponent(c)}`}
                    className="rounded-full border border-white/12 px-3.5 py-1.5 text-xs text-zinc-300 transition hover:border-white/40 hover:text-white"
                  >
                    {c}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* category marquee */}
          <div className="mt-14 overflow-hidden border-y border-white/10 py-3">
            <div className="animate-marquee flex w-max gap-8 pr-8">
              {[...CATEGORIES, ...CATEGORIES, ...CATEGORIES].map((c, k) => (
                <span key={`${c}-${k}`} className="font-display flex items-center gap-8 text-2xl whitespace-nowrap text-zinc-600">
                  {c}
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400/50" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* -------------------------------------------------- lead story */}
      <section className="px-5 pt-14 pb-6">
        <div className="mx-auto max-w-7xl">
          <Featured p={feat} />
        </div>
      </section>

      {/* -------------------------------------------------- filter + list */}
      <section className="px-5 py-14">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[10px] tracking-[0.28em] text-zinc-500 uppercase">The archive</p>
              <h2 className="font-display mt-2 text-4xl text-white sm:text-5xl">
                {cat === 'All' ? 'Latest stories' : cat}
              </h2>
            </div>
            <label className="glass flex h-12 w-full items-center gap-3 rounded-full px-5 text-zinc-400 focus-within:text-white lg:w-80">
              <Icon name="search" className="h-4 w-4 shrink-0" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search battery, MacBook, IMEI…"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
                aria-label="Search the journal"
              />
              {q && (
                <button onClick={() => setQ('')} aria-label="Clear search" className="text-zinc-500 hover:text-white">
                  <Icon name="close" className="h-4 w-4" />
                </button>
              )}
            </label>
          </div>

          <div className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-1">
            {(['All', ...CATEGORIES] as const).map((c) => {
              const on = cat === c;
              return (
                <button
                  key={c}
                  onClick={() => setCat(c as 'All' | Category)}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-all duration-300 ${
                    on
                      ? 'border-white bg-white text-black'
                      : 'border-white/12 text-zinc-400 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {c}
                  <span className={`text-[10px] ${on ? 'text-zinc-500' : 'text-zinc-600'}`}>
                    {c === 'All' ? POSTS.length : counts(c as Category)}
                  </span>
                </button>
              );
            })}
          </div>

          {list.length === 0 ? (
            <div className="mt-12 rounded-[28px] border border-dashed border-white/15 px-6 py-20 text-center">
              <p className="font-display text-3xl text-white">Nothing filed under that yet.</p>
              <p className="mt-2 text-sm text-zinc-500">Try another category, or clear the search.</p>
              <button
                onClick={() => {
                  setQ('');
                  setCat('All');
                }}
                className="mt-6 h-12 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.03]"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="mt-10 space-y-10">
              {list.map((p, i) => (
                <PostRow key={p.slug} p={p} i={i} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* -------------------------------------------------- editors' rail */}
      <section className="border-y border-white/10 bg-white/[.015] px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[0.28em] text-zinc-500 uppercase">From the bench</p>
              <h2 className="font-display mt-2 text-4xl text-white sm:text-5xl">Editors’ picks</h2>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => scrollRail(-1)}
                disabled={picks === 0}
                aria-label="Previous"
                className="grid h-11 w-11 place-items-center rounded-full border border-white/12 text-zinc-300 transition hover:border-white/40 hover:text-white disabled:opacity-30"
              >
                <Icon name="back" className="h-4 w-4" />
              </button>
              <button
                onClick={() => scrollRail(1)}
                disabled={picks >= editors.length - 3}
                aria-label="Next"
                className="grid h-11 w-11 place-items-center rounded-full border border-white/12 text-zinc-300 transition hover:border-white/40 hover:text-white disabled:opacity-30"
              >
                <Icon name="arrow" className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div ref={rail} className="no-scrollbar mt-8 flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory">
            {editors.map((p) => (
              <Link key={p.slug} to={`/blog/${p.slug}`} className="group w-[17rem] shrink-0 snap-start sm:w-[19rem]">
                <Cover
                  kind={p.art.kind}
                  tone={p.art.tone}
                  a={p.art.a}
                  b={p.art.b}
                  num={p.art.num}
                  className="h-40 w-full"
                />
                <div className="mt-4 flex items-center gap-2">
                  <CatTag cat={p.cat} />
                  <span className="text-[11px] text-zinc-600">{p.read} min</span>
                </div>
                <h3 className="font-display mt-2.5 text-2xl leading-tight text-white transition-colors group-hover:text-sky-200">
                  {p.title}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors group-hover:text-zinc-300">
                  {AUTHORS[p.author].name}
                  <Icon name="arrow" className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- contributors + signup */}
      <section className="px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
            <div>
              <p className="text-[10px] tracking-[0.28em] text-zinc-500 uppercase">Contributors</p>
              <h2 className="font-display mt-3 text-4xl text-white sm:text-5xl">Who writes this</h2>
              <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {Object.entries(AUTHORS).map(([key, a]) => (
                  <div key={key} className="flex items-start gap-4 py-5">
                    <Avatar name={a.name} className="h-11 w-11 text-sm" />
                    <div>
                      <p className="font-medium text-white">{a.name}</p>
                      <p className="text-xs tracking-wide text-sky-300/80">{a.role}</p>
                      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-500">{a.bio}</p>
                    </div>
                    <span className="ml-auto shrink-0 text-xs text-zinc-600 tabular-nums">
                      {POSTS.filter((p) => p.author === key).length} stories
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[32px] border border-white/12 p-8 sm:p-10">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(80% 70% at 8% 0%, rgba(56,189,248,.22), transparent 58%), radial-gradient(70% 70% at 100% 100%, rgba(217,70,239,.18), transparent 60%), #08080e',
                }}
              />
              <div className="grain absolute inset-0" />
              <div className="relative">
                <span className="font-display text-7xl leading-none text-white/15">№04</span>
                <h3 className="font-display mt-4 text-4xl leading-tight text-white sm:text-5xl">
                  Get the next issue
                  <br />
                  <span className="text-sky-200 italic">before it lands.</span>
                </h3>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-zinc-400">
                  One email a month: price movements in the Dhaka market, new inspection findings, and
                  the restock list before it goes public. No noise.
                </p>
                <JournalSignup />
                <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-xs text-zinc-500">
                  <span className="flex items-center gap-2">
                    <Icon name="check" className="h-3.5 w-3.5 text-emerald-400" /> 6,400 subscribers
                  </span>
                  <span className="flex items-center gap-2">
                    <Icon name="mail" className="h-3.5 w-3.5 text-sky-300" /> Unsubscribe in one click
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function JournalSignup({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState('');
  const [ok, setOk] = useState(false);
  if (ok) {
    return (
      <p className={`animate-pop mt-7 inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-5 py-3 text-sm text-emerald-300 ring-1 ring-emerald-400/25 ${compact ? 'mt-5' : ''}`}>
        <Icon name="check" className="h-4 w-4" /> You’re on the list — first issue lands next month.
      </p>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (email.includes('@')) setOk(true);
      }}
      className={`glass flex max-w-md items-center gap-2 rounded-full p-1.5 pl-5 ${compact ? 'mt-5' : 'mt-7'}`}
    >
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@email.com"
        aria-label="Email address"
        className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
      />
      <button className="h-11 shrink-0 rounded-full bg-white px-5 text-sm font-medium text-black transition hover:scale-[1.03]">
        Subscribe
      </button>
    </form>
  );
}

/* ------------------------------------------------- home page teaser band */
export function JournalSection() {
  const [picks, setPicks] = useState<Post[]>(() => sortedPosts().slice(0, 4));

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/blog?published=true`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const list = json?.data || json;
        if (Array.isArray(list) && list.length > 0) {
          const liveList = list.map(mapBackendArticleToPost);
          setPicks(liveList.slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return (
    <section className="rules relative overflow-hidden border-y border-white/10 px-5 py-24 sm:py-32">
      <div className="grain pointer-events-none absolute inset-0" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(60% 60% at 85% 10%, rgba(56,189,248,.14), transparent 62%)' }}
      />
      <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <Reveal>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-[10px] tracking-[0.28em] text-zinc-500 uppercase">The Journal</p>
            <h2 className="font-display mt-4 text-5xl leading-[0.95] text-white sm:text-6xl">
              Notes from
              <br />
              the <span className="text-sky-200 italic">inspection</span>
              <br />
              bench.
            </h2>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-zinc-400">
              What refurbished really means, what your old phone is worth this month, and the checks
              that separate a bargain from a mistake.
            </p>
            <Link
              to="/blog"
              className="group mt-8 inline-flex h-13 items-center gap-3 rounded-full border border-white/15 px-6 py-3.5 text-sm font-medium text-white transition hover:border-white/45 hover:bg-white/5"
            >
              Read the journal
              <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1.5" />
            </Link>
          </div>
        </Reveal>

        <div className="divide-y divide-white/10 border-t border-white/10">
          {picks.map((p, i) => (
            <Reveal key={p.slug} delay={i * 80}>
              <Link to={`/blog/${p.slug}`} className="group flex items-start gap-5 py-6 transition-colors">
                <span className="font-display w-10 shrink-0 pt-1 text-2xl text-white/20 transition-colors group-hover:text-sky-300/70">
                  {p.art.num}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <CatTag cat={p.cat} />
                    <span className="text-[11px] text-zinc-600">{p.read} min read</span>
                  </div>
                  <h3 className="font-display mt-2.5 text-2xl leading-tight text-white transition-colors group-hover:text-sky-100 sm:text-[1.7rem]">
                    {p.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-500">{p.standfirst}</p>
                </div>
                <Icon
                  name="arrow"
                  className="mt-2 h-4 w-4 shrink-0 text-zinc-700 transition-all duration-500 group-hover:translate-x-1 group-hover:text-white"
                />
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
