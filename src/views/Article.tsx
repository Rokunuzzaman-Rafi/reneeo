'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AUTHORS, fmtPostDate, prevNext, relatedTo, tocOf, type Post } from '../blog';
import { Link } from '../router';
import { waLink } from '../whatsapp';
import { Cover } from '../components/Cover';
import { Avatar, Icon, Reveal, WhatsAppButton } from '../components/ui';

function Blocks({ p }: { p: Post }) {
  let h = -1;
  return (
    <div className="prose-rn space-y-6">
      {p.blocks.map((b, i) => {
        if (b.t === 'h2') {
          h += 1;
          const idx = h;
          return (
            <h2
              key={i}
              id={`sec-${idx}`}
              className="font-display scroll-mt-40 pt-6 text-[2rem] leading-tight text-white sm:text-[2.4rem]"
            >
              <span className="mr-3 align-middle text-sm tracking-[0.2em] text-sky-400/70 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>
              {b.v}
            </h2>
          );
        }
        if (b.t === 'p')
          return (
            <p key={i} className="text-[17px] leading-[1.75] text-zinc-300">
              {b.v}
            </p>
          );
        if (b.t === 'ul')
          return (
            <ul key={i} className="space-y-3">
              {b.v.map((x) => (
                <li key={x} className="text-[16px] leading-relaxed text-zinc-300">
                  {x}
                </li>
              ))}
            </ul>
          );
        if (b.t === 'quote')
          return (
            <figure key={i} className="my-9 border-l-2 border-sky-400/70 pl-6 sm:pl-8">
              <blockquote className="font-display text-[1.75rem] leading-[1.25] text-white italic sm:text-[2.1rem]">
                “{b.v}”
              </blockquote>
              {b.by && <figcaption className="mt-3 text-xs tracking-[0.18em] text-zinc-500 uppercase">{b.by}</figcaption>}
            </figure>
          );
        if (b.t === 'tip')
          return (
            <aside key={i} className="my-8 overflow-hidden rounded-[22px] border border-sky-400/25 bg-sky-400/[.06]">
              <div className="flex items-center gap-2 border-b border-sky-400/20 px-5 py-3">
                <Icon name="sparkle" className="h-4 w-4 text-sky-300" />
                <span className="text-[10px] font-medium tracking-[0.2em] text-sky-200 uppercase">
                  {b.label ?? 'Worth knowing'}
                </span>
              </div>
              <p className="px-5 py-4 text-[15px] leading-relaxed text-zinc-200">{b.v}</p>
            </aside>
          );
        if (b.t === 'stats')
          return (
            <div key={i} className="my-8 grid divide-y divide-white/10 border-y border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {b.items.map((s) => (
                <div key={s.k} className="px-5 py-5 sm:first:pl-0 sm:last:pr-0">
                  <p className="font-display text-4xl text-white sm:text-5xl">{s.v}</p>
                  <p className="mt-1 text-xs tracking-wide text-zinc-500">{s.k}</p>
                </div>
              ))}
            </div>
          );
        if (b.t === 'img')
          return (
            <figure key={i} className="my-8 overflow-hidden rounded-[24px] border border-white/10 bg-white/[.02]">
              <img
                src={b.url}
                alt={b.alt || p.title}
                className="w-full h-auto max-h-[500px] object-cover"
                loading="lazy"
              />
              {b.caption && (
                <figcaption className="p-3 text-center text-xs text-zinc-400 italic">
                  {b.caption}
                </figcaption>
              )}
            </figure>
          );
        if (b.t === 'table')
          return (
            <div key={i} className="my-8 overflow-x-auto rounded-[20px] border border-white/10">
              <table className="w-full min-w-[26rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-white/[.04]">
                    {b.head.map((x) => (
                      <th key={x} className="px-4 py-3 text-[10px] font-medium tracking-[0.16em] text-zinc-400 uppercase">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[.07]">
                  {b.rows.map((r) => (
                    <tr key={r.join('|')} className="transition-colors hover:bg-white/[.03]">
                      {r.map((c, k) => (
                        <td key={k} className={`px-4 py-3 ${k === 0 ? 'text-zinc-200' : 'text-zinc-400 tabular-nums'}`}>
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        return null;
      })}
    </div>
  );
}

export function ArticlePage({ p }: { p: Post }) {
  const a = AUTHORS[p.author];
  const heads = useMemo(() => tocOf(p), [p]);
  const related = useMemo(() => relatedTo(p), [p]);
  const { prev, next } = useMemo(() => prevNext(p), [p]);
  const [progress, setProgress] = useState(0);
  const [showBar, setShowBar] = useState(false);
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = `${p.title} — The Reneoo Journal`;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [p]);

  useEffect(() => {
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const top = el.offsetTop;
      const span = el.offsetHeight - window.innerHeight * 0.4;
      const pct = Math.min(100, Math.max(0, ((window.scrollY - top) / span) * 100));
      setProgress(pct);
      setShowBar(window.scrollY > top + 220);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [p]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const i = Number((e.target as HTMLElement).id.replace('sec-', ''));
            if (!Number.isNaN(i)) setActive(i);
          }
        });
      },
      { rootMargin: '-25% 0px -60% 0px' },
    );
    heads.forEach((_, i) => {
      const el = document.getElementById(`sec-${i}`);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [heads, p]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="page-in">
      {/* reading bar */}
      <div
        className={`fixed inset-x-0 top-[4.25rem] z-40 transition-all duration-500 ${
          showBar ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
        }`}
      >
        <div className="mx-3 rounded-full border border-white/10 bg-zinc-950/85 px-4 py-2 backdrop-blur-2xl sm:mx-6">
          <div className="mx-auto flex max-w-7xl items-center gap-4">
            <span className="hidden shrink-0 rounded-full border border-white/12 px-2.5 py-1 text-[9px] tracking-[0.18em] text-zinc-400 uppercase sm:block">
              {p.cat}
            </span>
            <p className="font-display min-w-0 flex-1 truncate text-lg text-white">{p.title}</p>
            <span className="shrink-0 text-[11px] text-zinc-500 tabular-nums">{Math.round(progress)}%</span>
            <button onClick={copy} aria-label="Copy link" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white">
              <Icon name={copied ? 'check' : 'share'} className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="mx-auto mt-1.5 h-[2px] max-w-7xl overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-fuchsia-500"
            style={{ width: `${progress}%`, transition: 'width .15s linear' }}
          />
        </div>
      </div>

      {/* header */}
      <header className="rules relative overflow-hidden border-b border-white/10 px-5 pt-28 pb-10 sm:pt-36">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(65% 60% at 15% 0%, ${p.art.a}66, transparent 62%)` }}
        />
        <div className="grain pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-4xl">
          <nav className="mb-8 flex items-center gap-2 text-xs text-zinc-500">
            <Link to="/" className="transition hover:text-white">Home</Link>
            <span>/</span>
            <Link to="/blog" className="transition hover:text-white">Journal</Link>
            <span>/</span>
            <span className="text-zinc-300">{p.cat}</span>
          </nav>

          <span className="inline-block rounded-full border border-white/12 px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-zinc-300 uppercase">
            {p.cat}
          </span>
          <h1 className="font-display mt-6 text-[2.7rem] leading-[0.98] tracking-[-0.01em] text-white sm:text-7xl">
            {p.title}
          </h1>
          <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-zinc-400 sm:text-xl">{p.standfirst}</p>

          <div className="mt-9 flex flex-wrap items-center gap-5 border-t border-white/10 pt-6">
            <div className="flex items-center gap-3">
              <Avatar name={a.name} className="h-11 w-11 text-sm" />
              <div>
                <p className="text-sm font-medium text-white">{a.name}</p>
                <p className="text-xs text-zinc-500">{a.role}</p>
              </div>
            </div>
            <span className="hidden h-8 w-px bg-white/10 sm:block" />
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
              <span className="flex items-center gap-1.5">
                <Icon name="calendar" className="h-3.5 w-3.5" /> {fmtPostDate(p.date)}
              </span>
              <span className="flex items-center gap-1.5">
                <Icon name="clock" className="h-3.5 w-3.5" /> {p.read} min read
              </span>
              <span className="flex items-center gap-1.5">
                <Icon name="eye" className="h-3.5 w-3.5" /> {(p.read * 412 + 1200).toLocaleString('en-IN')} views
              </span>
            </p>
          </div>
        </div>
      </header>

      {/* cover */}
      <section className="px-5 pt-10">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            {p.coverImageUrl ? (
              <div className="h-64 w-full sm:h-[22rem] lg:h-[27rem] rounded-[32px] overflow-hidden border border-white/12 relative bg-zinc-900 shadow-2xl">
                <img
                  src={p.coverImageUrl}
                  alt={p.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
              </div>
            ) : (
              <Cover
                kind={p.art.kind}
                tone={p.art.tone}
                a={p.art.a}
                b={p.art.b}
                num={p.art.num}
                label={p.cat}
                tall
                className="h-64 w-full sm:h-[22rem] lg:h-[27rem]"
              />
            )}
          </Reveal>
        </div>
      </section>

      {/* body */}
      <section ref={articleRef} className="px-5 py-14">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16">
          <article className="min-w-0 max-w-2xl lg:max-w-none">
            <Blocks p={p} />

            {/* tags */}
            <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-white/10 pt-6">
              <span className="mr-1 text-[10px] tracking-[0.2em] text-zinc-600 uppercase">Filed under</span>
              {p.tags.map((t) => (
                <Link
                  key={t}
                  to={`/blog?q=${encodeURIComponent(t)}`}
                  className="rounded-full border border-white/12 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-white/40 hover:text-white"
                >
                  {t}
                </Link>
              ))}
            </div>

            {/* share */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="text-xs tracking-[0.18em] text-zinc-600 uppercase">Share</span>
              <WhatsAppButton
                href={waLink(`Thought you’d find this useful — “${p.title}” from the Reneoo Journal: ${typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://reneoo.com'}#/blog/${p.slug}`)}
                label="WhatsApp"
                size="sm"
              />
              <button
                onClick={copy}
                className="flex h-9 items-center gap-2 rounded-full border border-white/12 px-4 text-xs text-zinc-300 transition hover:border-white/40 hover:text-white"
              >
                <Icon name={copied ? 'check' : 'share'} className="h-3.5 w-3.5" />
                {copied ? 'Link copied' : 'Copy link'}
              </button>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent((typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://reneoo.com') + '#/blog/' + p.slug)}`}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 items-center gap-2 rounded-full border border-white/12 px-4 text-xs text-zinc-300 transition hover:border-white/40 hover:text-white"
              >
                <Icon name="external" className="h-3.5 w-3.5" /> Facebook
              </a>
            </div>

            {/* author */}
            <div className="mt-12 overflow-hidden rounded-[26px] border border-white/10 bg-white/[.03] p-6 sm:p-7">
              <div className="flex flex-wrap items-start gap-5">
                <Avatar name={a.name} className="h-14 w-14 text-base" />
                <div className="min-w-[12rem] flex-1">
                  <p className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">Written by</p>
                  <p className="font-display mt-1 text-2xl text-white">{a.name}</p>
                  <p className="text-xs text-sky-300/80">{a.role}</p>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-zinc-400">{a.bio}</p>
                </div>
                <div className="flex gap-2">
                  <Link
                    to="/products"
                    className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-xs font-medium text-black transition hover:scale-[1.03]"
                  >
                    <Icon name="bag" className="h-3.5 w-3.5" /> Shop devices
                  </Link>
                  <Link
                    to="/servicing"
                    className="glass flex h-11 items-center gap-2 rounded-full px-5 text-xs font-medium text-white transition hover:bg-white/10"
                  >
                    <Icon name="wrench" className="h-3.5 w-3.5" /> Book a repair
                  </Link>
                </div>
              </div>
            </div>

            {/* prev / next */}
            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              {prev && (
                <Link to={`/blog/${prev.slug}`} className="group rounded-[24px] border border-white/10 p-5 transition hover:border-white/30 hover:bg-white/[.03]">
                  <span className="flex items-center gap-2 text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
                    <Icon name="back" className="h-3 w-3 transition-transform group-hover:-translate-x-1" /> Older
                  </span>
                  <p className="font-display mt-2.5 text-xl leading-tight text-white transition-colors group-hover:text-sky-200">
                    {prev.title}
                  </p>
                </Link>
              )}
              {next && (
                <Link
                  to={`/blog/${next.slug}`}
                  className="group rounded-[24px] border border-white/10 p-5 text-right transition hover:border-white/30 hover:bg-white/[.03] sm:col-start-2"
                >
                  <span className="flex items-center justify-end gap-2 text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
                    Newer <Icon name="arrow" className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                  </span>
                  <p className="font-display mt-2.5 text-xl leading-tight text-white transition-colors group-hover:text-sky-200">
                    {next.title}
                  </p>
                </Link>
              )}
            </div>
          </article>

          {/* TOC */}
          <aside className="hidden lg:block">
            <div className="sticky top-40">
              <p className="text-[10px] tracking-[0.24em] text-zinc-600 uppercase">In this story</p>
              <ol className="mt-4 space-y-1 border-l border-white/10">
                {heads.map((h, i) => (
                  <li key={h.v}>
                    <a
                      href={`#sec-${i}`}
                      className={`-ml-px block border-l-2 py-2 pl-4 text-[13px] leading-snug transition-all duration-300 ${
                        active === i
                          ? 'border-sky-400 text-white'
                          : 'border-transparent text-zinc-500 hover:border-white/25 hover:text-zinc-200'
                      }`}
                    >
                      {h.v}
                    </a>
                  </li>
                ))}
              </ol>
              <div className="mt-8 rounded-[22px] border border-white/10 bg-white/[.03] p-5">
                <p className="font-display text-xl leading-tight text-white">Looking for a device?</p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                  Every certified unit ships with the report this story describes.
                </p>
                <Link
                  to="/products"
                  className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-white text-xs font-medium text-black transition hover:scale-[1.03]"
                >
                  Browse the collection <Icon name="arrow" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* related */}
      <section className="border-t border-white/10 bg-white/[.015] px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[0.28em] text-zinc-500 uppercase">Keep reading</p>
              <h2 className="font-display mt-2 text-4xl text-white sm:text-5xl">Related stories</h2>
            </div>
            <Link to="/blog" className="group inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white">
              All stories <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r, i) => (
              <Reveal key={r.slug} delay={i * 90}>
                <Link to={`/blog/${r.slug}`} className="group block h-full">
                  <Cover
                    kind={r.art.kind}
                    tone={r.art.tone}
                    a={r.art.a}
                    b={r.art.b}
                    num={r.art.num}
                    className="h-36 w-full"
                  />
                  <div className="mt-4 flex items-center gap-2.5">
                    <span className="rounded-full border border-white/12 px-2.5 py-1 text-[9px] tracking-[0.16em] text-zinc-400 uppercase">
                      {r.cat}
                    </span>
                    <span className="text-[11px] text-zinc-600">{r.read} min</span>
                  </div>
                  <h3 className="font-display mt-2.5 text-2xl leading-tight text-white transition-colors group-hover:text-sky-200">
                    {r.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-500">{r.standfirst}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
