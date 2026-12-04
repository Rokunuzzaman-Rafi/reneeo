'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { taka, lowestPrice, PRODUCTS } from '../data';
import { Link } from '../router';
import { brain, STARTER_CHIPS, type BotReply } from '../assistant';
import { useStore } from '../store';
import { waLink } from '../whatsapp';
import { Device } from './Devices';
import { Icon, WhatsAppIcon } from './ui';

interface Msg {
  id: number;
  who: 'bot' | 'me';
  text: string;
  reply?: BotReply;
  time: number;
}

const K = 'reneoo-chat';
const readLog = (): Msg[] => {
  try {
    if (typeof window === 'undefined') return [];
    return (JSON.parse(localStorage.getItem(K) ?? '[]') as Msg[]).slice(-40);
  } catch {
    return [];
  }
};

/* markdown-lite: **bold** and line breaks and bullets */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => (
        <span key={i} className="block">
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={j} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            ) : (
              <span key={j}>{part}</span>
            ),
          )}
        </span>
      ))}
    </>
  );
}

const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });

export function Assistant({
  lifted,
  likes,
  onAdd,
}: {
  lifted: boolean;
  likes: Set<string>;
  onAdd: (id: string) => void;
}) {
  const { user, orders } = useStore();
  const [open, setOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState('');
  const [log, setLog] = useState<Msg[]>(readLog);
  const scroller = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const liftedCls = lifted ? 'bottom-24 lg:bottom-6' : 'bottom-4 sm:bottom-6';

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') localStorage.setItem(K, JSON.stringify(log.slice(-40)));
    } catch {
      /* ignore */
    }
  }, [log]);

  /* teaser bubble once per visitor */
  useEffect(() => {
    if (log.length) return;
    const t = window.setTimeout(() => setTeaser(true), 4000);
    const t2 = window.setTimeout(() => setTeaser(false), 16000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
    };
  }, [log.length]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [log, typing, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      setInput('');
      setTeaser(false);
      const me: Msg = { id: Date.now(), who: 'me', text, time: Date.now() };
      setLog((l) => [...l, me]);
      setTyping(true);
      window.clearTimeout(timer.current);

      let sessionId: string | undefined;
      if (typeof window !== 'undefined') {
        try {
          sessionId = sessionStorage.getItem('reneoo_ai_session') || `sess_${Date.now()}`;
          sessionStorage.setItem('reneoo_ai_session', sessionId);
        } catch {}
      }

      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/growth/ai-sales/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: text,
          sessionId,
          userId: user?.id,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const res = json?.data;
          if (res?.replyMarkdown) {
            setTyping(false);
            const matchedProd = res.recommendedProduct?.id
              ? PRODUCTS.find((p) => p.id === res.recommendedProduct.id)
              : null;
            const botReply: BotReply = {
              text: res.replyMarkdown,
              chips: ['Best phone under ৳60,000', 'Compare iPhone 15 Pro and S23 Ultra', 'Sell my iPhone 13', 'Screen repair price'],
              products: matchedProd ? [matchedProd] : undefined,
              links: [{ label: 'Browse certified collection', to: '/products' }],
            };
            setLog((l) => [...l, { id: Date.now() + 1, who: 'bot', text: res.replyMarkdown, reply: botReply, time: Date.now() }]);
            return;
          }
          throw new Error('Local fallback');
        })
        .catch(() => {
          const reply = brain(text, { user, orders, likes });
          setTyping(false);
          setLog((l) => [...l, { id: Date.now() + 1, who: 'bot', text: reply.text, reply, time: Date.now() }]);
        });
    },
    [user, orders, likes],
  );

  const greeting: Msg = {
    id: 0,
    who: 'bot',
    time: Date.now(),
    text: `Hi${user ? ` ${user.name.split(' ')[0]}` : ''}! 👋 I’m **Reneo**, your gadget assistant.\nAsk me for a recommendation by budget, a price, a trade-in value, a repair cost — or to check your order.`,
    reply: { text: '', chips: STARTER_CHIPS },
  };
  const shown = log.length ? log : [greeting];

  return (
    <>
      {/* ---------------- panel ---------------- */}
      <section
        aria-label="AI sales assistant"
        className={`fixed right-3 z-[86] flex w-[calc(100vw-1.5rem)] max-w-[386px] flex-col overflow-hidden rounded-[28px] border border-white/12 bg-zinc-950/95 shadow-[0_30px_90px_rgba(0,0,0,0.75)] backdrop-blur-3xl transition-all duration-400 ease-[cubic-bezier(.2,.8,.2,1)] sm:right-6 ${liftedCls} ${
          open ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
        }`}
        style={{ height: 'min(600px, calc(100vh - 8rem))' }}
      >
        {/* header */}
        <header
          className="relative flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3.5"
          style={{ background: 'radial-gradient(80% 140% at 0% 0%, rgba(56,189,248,.25), transparent 60%), rgba(10,10,16,.6)' }}
        >
          <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 via-indigo-500 to-fuchsia-500 text-white shadow-[0_0_24px_rgba(99,102,241,0.6)]">
            <Icon name="sparkle" className="h-5 w-5" />
            <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-zinc-950 bg-emerald-400" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Reneo · AI assistant</p>
            <p className="truncate text-[11px] text-zinc-400">
              {typing ? 'Typing…' : 'Online · replies instantly'}
            </p>
          </div>
          <a
            href={waLink('Hi Reneoo, I have a question about your devices')}
            target="_blank"
            rel="noreferrer"
            title="Chat with a human on WhatsApp"
            aria-label="Chat with a human on WhatsApp"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/5 text-zinc-300 transition hover:bg-[#25D366] hover:text-white"
          >
            <WhatsAppIcon className="h-4 w-4" />
          </a>
          <button
            onClick={() => setOpen(false)}
            aria-label="Close assistant"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </header>

        {/* messages */}
        <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {shown.map((m) => (
            <div key={m.id} className={m.who === 'me' ? 'flex justify-end' : 'flex justify-start'}>
              <div className={`max-w-[88%] ${m.who === 'me' ? 'items-end' : ''}`}>
                {m.who === 'bot' && (
                  <div className="mb-1 flex items-center gap-1.5 pl-1">
                    <span className="grid h-5 w-5 place-items-center rounded-md bg-gradient-to-br from-sky-400 to-fuchsia-500 text-[9px] text-white">R</span>
                    <span className="text-[10px] text-zinc-500">Reneo</span>
                    <span className="text-[10px] text-zinc-600">{clock(m.time)}</span>
                  </div>
                )}
                <div
                  className={`rounded-3xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                    m.who === 'me'
                      ? 'rounded-br-lg bg-white text-black'
                      : 'rounded-bl-lg bg-white/[.06] text-zinc-200 ring-1 ring-white/10'
                  }`}
                >
                  <Rich text={m.text} />
                </div>

                {/* product cards */}
                {!!m.reply?.products?.length && (
                  <div className="mt-2 space-y-2">
                    {m.reply.products.map((p) => {
                      const out = p.stock === 0;
                      return (
                        <div key={p.id} className="animate-pop flex items-center gap-3 rounded-2xl bg-black/40 p-2.5 ring-1 ring-white/10">
                          <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-white/5">
                            <Device kind={p.kind} tone={p.tone} className="h-12 w-12" />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="block truncate text-[13px] font-medium text-white hover:text-sky-300">
                              {p.name}
                            </Link>
                            <p className="truncate text-[11px] text-zinc-500">
                              {out ? 'Sold out · pre-order' : `From ${taka(lowestPrice(p))}`} · {p.battery}% battery
                            </p>
                            <div className="mt-1.5 flex gap-1.5">
                              <Link
                                to={`/product/${p.id}`}
                                onClick={() => setOpen(false)}
                                className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white transition hover:bg-white/20"
                              >
                                View
                              </Link>
                              {out ? (
                                <span className="rounded-full bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-2.5 py-1 text-[10px] font-medium text-white">Pre-order</span>
                              ) : (
                                <button
                                  onClick={() => {
                                    onAdd(p.id);
                                    setLog((l) => [...l, { id: Date.now() + 2, who: 'bot', text: `Added the **${p.name}** to your bag 🛍️ Anything else — a case, a different colour, or shall we check out?`, time: Date.now() }]);
                                  }}
                                  className="rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-black transition hover:scale-105"
                                >
                                  Add to bag
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* links */}
                {!!m.reply?.links?.length && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.reply.links.map((l) => (
                      <Link
                        key={l.to + l.label}
                        to={l.to}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 text-[11px] font-medium text-sky-200 transition hover:bg-sky-400/20"
                      >
                        {l.label} <Icon name="arrow" className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}

                {/* whatsapp handoff */}
                {m.reply?.wa && (
                  <a
                    href={m.reply.wa}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-1.5 text-[11px] font-medium text-white transition hover:scale-[1.03]"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" /> Continue on WhatsApp
                  </a>
                )}

                {/* chips */}
                {!!m.reply?.chips?.length && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.reply.chips.map((c) => (
                      <button
                        key={c}
                        onClick={() => send(c)}
                        className="rounded-full border border-white/12 bg-white/[.04] px-3 py-1.5 text-[11px] text-zinc-300 transition hover:border-white/35 hover:text-white"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
                {m.who === 'me' && <p className="mt-1 pr-1 text-right text-[10px] text-zinc-600">{clock(m.time)}</p>}
              </div>
            </div>
          ))}

          {typing && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-3xl rounded-bl-lg bg-white/[.06] px-4 py-3 ring-1 ring-white/10">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" style={{ animationDelay: `${i * 120}ms` }} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="shrink-0 border-t border-white/10 p-3"
        >
          <div className="flex items-center gap-2 rounded-full bg-black/50 p-1.5 pl-4 ring-1 ring-white/10 focus-within:ring-sky-400/50">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about devices, prices, repairs…"
              className="min-w-0 flex-1 bg-transparent text-[13.5px] text-white outline-none placeholder:text-zinc-500"
              aria-label="Message the assistant"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-white transition hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
            >
              <Icon name="arrow" className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 px-1 text-center text-[10px] text-zinc-600">
            AI answers · may be imperfect · <a href={waLink('Hi Reneoo')} target="_blank" rel="noreferrer" className="text-zinc-500 underline underline-offset-2 hover:text-zinc-300">talk to a human</a>
          </p>
        </form>
      </section>

      {/* ---------------- teaser ---------------- */}
      <div
        className={`fixed right-3 z-[85] max-w-[240px] transition-all duration-500 sm:right-6 ${liftedCls} ${
          teaser && !open ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <button
          onClick={() => {
            setOpen(true);
            setTeaser(false);
          }}
          className="glass flex items-start gap-2.5 rounded-3xl rounded-br-lg p-3.5 pr-8 text-left shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
        >
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-fuchsia-500 text-white">
            <Icon name="sparkle" className="h-3.5 w-3.5" />
          </span>
          <span className="text-[12.5px] leading-snug text-zinc-200">Need a hand picking a device? Ask me anything.</span>
        </button>
        <button
          onClick={() => setTeaser(false)}
          aria-label="Dismiss"
          className="absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full text-zinc-500 transition hover:bg-white/10 hover:text-white"
        >
          <Icon name="close" className="h-3 w-3" />
        </button>
      </div>

      {/* ---------------- launcher ---------------- */}
      <button
        onClick={() => {
          setOpen((o) => !o);
          setTeaser(false);
        }}
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        className={`group fixed right-3 z-[87] grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-sky-400 via-indigo-500 to-fuchsia-500 text-white shadow-[0_14px_44px_rgba(99,102,241,0.55)] transition-all duration-300 hover:scale-110 active:scale-95 sm:right-6 ${liftedCls} ${
          open ? 'rotate-90 opacity-0' : 'opacity-100'
        }`}
      >
        <span className="animate-ping-soft absolute inset-0 rounded-full bg-indigo-500/40" />
        <Icon name="sparkle" className="relative h-6 w-6" />
        <span className="absolute -top-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full border-2 border-black bg-emerald-400 text-[9px] font-bold text-black">
          AI
        </span>
      </button>

      {/* close button when open (launcher hides itself) */}
      {open && (
        <button
          onClick={() => setOpen(false)}
          aria-label="Close AI assistant"
          className={`group fixed right-3 z-[87] grid h-14 w-14 place-items-center rounded-full bg-white text-black shadow-[0_14px_44px_rgba(0,0,0,0.6)] transition-all duration-300 hover:scale-110 active:scale-95 sm:right-6 ${liftedCls}`}
        >
          <Icon name="close" className="h-6 w-6" />
        </button>
      )}
    </>
  );
}
