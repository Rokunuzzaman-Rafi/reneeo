'use client';

import { useId } from 'react';
import { TONES, getToneGradient, type Kind, type Tone } from '../data';

export function Device({
  kind,
  tone,
  className = '',
}: {
  kind: Kind;
  tone: Tone;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const [a, b] = getToneGradient(tone);
  const body = `body-${id}`;
  const scr = `scr-${id}`;
  const gloss = `gloss-${id}`;
  const blur = `blur-${id}`;
  const dark = tone === 'black' || tone === 'midnight' || tone === 'purple' || tone === 'blue';

  return (
    <svg viewBox="0 0 200 200" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={body} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <linearGradient id={scr} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f7bff" />
          <stop offset=".55" stopColor="#8a4dff" />
          <stop offset="1" stopColor="#ff5fb7" />
        </linearGradient>
        <linearGradient id={gloss} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".38" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".08" />
        </linearGradient>
        <filter id={blur} x="-20%" y="-200%" width="140%" height="500%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      <ellipse cx="100" cy="190" rx="52" ry="5" fill="#000" opacity=".55" filter={`url(#${blur})`} />

      {kind === 'phone' && (
        <g>
          <rect x="58" y="12" width="84" height="174" rx="17" fill={`url(#${body})`} />
          <rect x="58.5" y="12.5" width="83" height="173" rx="16.5" stroke="#fff" strokeOpacity=".35" />
          <rect x="58" y="12" width="84" height="174" rx="17" fill={`url(#${gloss})`} />
          <rect x="66" y="20" width="40" height="40" rx="11" fill="#000" fillOpacity={dark ? 0.28 : 0.14} stroke="#fff" strokeOpacity=".25" />
          {[
            [78, 32],
            [78, 50],
            [95, 41],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="7.5" fill="#0b0b0e" stroke="#fff" strokeOpacity=".4" />
              <circle cx={cx} cy={cy} r="4.2" fill="#1d2433" />
              <circle cx={cx - 1.4} cy={cy - 1.4} r="1.2" fill="#8fb4ff" opacity=".9" />
            </g>
          ))}
          <circle cx="98" cy="25" r="2" fill="#fff" opacity=".7" />
          <circle cx="100" cy="112" r="8" fill="#fff" opacity=".16" />
        </g>
      )}

      {kind === 'laptop' && (
        <g>
          <rect x="30" y="38" width="140" height="92" rx="7" fill={`url(#${body})`} />
          <rect x="35" y="43" width="130" height="82" rx="3.5" fill="#050507" />
          <rect x="36" y="44" width="128" height="80" rx="3" fill={`url(#${scr})`} />
          <circle cx="100" cy="40.5" r="1" fill="#000" opacity=".6" />
          <rect x="86" y="44" width="28" height="4" rx="2" fill="#000" />
          <circle cx="70" cy="92" r="26" fill="#fff" opacity=".12" />
          <rect x="50" y="62" width="44" height="5" rx="2.5" fill="#fff" opacity=".7" />
          <rect x="50" y="72" width="28" height="3" rx="1.5" fill="#fff" opacity=".4" />
          <path d="M12 134h176c0 5-4 9-9 9H21c-5 0-9-4-9-9Z" fill={`url(#${body})`} />
          <rect x="82" y="134" width="36" height="3" rx="1.5" fill="#000" opacity=".3" />
          <rect x="30" y="38" width="140" height="92" rx="7" fill={`url(#${gloss})`} />
        </g>
      )}

      {kind === 'tablet' && (
        <g>
          <rect x="34" y="20" width="132" height="160" rx="15" fill={`url(#${body})`} />
          <rect x="34.5" y="20.5" width="131" height="159" rx="14.5" stroke="#fff" strokeOpacity=".35" />
          <rect x="40" y="26" width="120" height="148" rx="10" fill="#050507" />
          <rect x="41.5" y="27.5" width="117" height="145" rx="9" fill={`url(#${scr})`} />
          <circle cx="75" cy="70" r="30" fill="#fff" opacity=".13" />
          <rect x="54" y="118" width="60" height="6" rx="3" fill="#fff" opacity=".7" />
          <rect x="54" y="130" width="40" height="4" rx="2" fill="#fff" opacity=".4" />
          <rect x="34" y="20" width="132" height="160" rx="15" fill={`url(#${gloss})`} />
        </g>
      )}

      {kind === 'watch' && (
        <g>
          <rect x="72" y="6" width="56" height="64" rx="12" fill="#1c1c22" />
          <rect x="72" y="130" width="56" height="64" rx="12" fill="#1c1c22" />
          <rect x="72" y="6" width="56" height="64" rx="12" fill={`url(#${body})`} opacity=".35" />
          <rect x="72" y="130" width="56" height="64" rx="12" fill={`url(#${body})`} opacity=".35" />
          <rect x="54" y="48" width="92" height="104" rx="27" fill={`url(#${body})`} />
          <rect x="146" y="80" width="7" height="20" rx="3.5" fill={`url(#${body})`} />
          <rect x="60" y="54" width="80" height="92" rx="21" fill="#020203" />
          <circle cx="100" cy="100" r="30" stroke="#ff375f" strokeWidth="5" strokeDasharray="130 60" strokeLinecap="round" />
          <circle cx="100" cy="100" r="21" stroke="#30d158" strokeWidth="5" strokeDasharray="90 50" strokeLinecap="round" />
          <circle cx="100" cy="100" r="12" stroke="#64d2ff" strokeWidth="5" strokeDasharray="50 30" strokeLinecap="round" />
          <rect x="54" y="48" width="92" height="104" rx="27" fill={`url(#${gloss})`} />
        </g>
      )}

      {kind === 'buds' && (
        <g>
          <rect x="68" y="30" width="22" height="58" rx="11" fill={`url(#${body})`} />
          <rect x="110" y="30" width="22" height="58" rx="11" fill={`url(#${body})`} />
          <circle cx="79" cy="42" r="8" fill="#000" opacity=".12" />
          <circle cx="121" cy="42" r="8" fill="#000" opacity=".12" />
          <rect x="52" y="78" width="96" height="92" rx="40" fill={`url(#${body})`} />
          <path d="M52 112h96" stroke="#000" strokeOpacity=".18" strokeWidth="1.5" />
          <circle cx="100" cy="132" r="3" fill="#30d158" />
          <rect x="52" y="78" width="96" height="92" rx="40" fill={`url(#${gloss})`} />
          <rect x="52.5" y="78.5" width="95" height="91" rx="39.5" stroke="#fff" strokeOpacity=".4" />
        </g>
      )}

      {kind === 'headphones' && (
        <g>
          <path d="M48 118V98a52 52 0 0 1 104 0v20" stroke={`url(#${body})`} strokeWidth="9" strokeLinecap="round" />
          <path d="M48 118V98a52 52 0 0 1 104 0v20" stroke="#fff" strokeOpacity=".25" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="34" y="102" width="32" height="64" rx="16" fill={`url(#${body})`} />
          <rect x="134" y="102" width="32" height="64" rx="16" fill={`url(#${body})`} />
          <rect x="34" y="102" width="32" height="64" rx="16" fill={`url(#${gloss})`} />
          <rect x="134" y="102" width="32" height="64" rx="16" fill={`url(#${gloss})`} />
          <ellipse cx="58" cy="134" rx="6" ry="22" fill="#000" opacity=".25" />
          <ellipse cx="142" cy="134" rx="6" ry="22" fill="#000" opacity=".25" />
        </g>
      )}
    </svg>
  );
}
