import { TONE_GLOW, type Kind, type Tone } from '../data';
import { Device } from './Devices';

/** Editorial cover art, generated from the post's accent colours + a device. */
export function Cover({
  kind,
  tone,
  a,
  b,
  num,
  label,
  className = '',
  tall = false,
}: {
  kind: Kind;
  tone: Tone;
  a: string;
  b: string;
  num: string;
  label?: string;
  className?: string;
  tall?: boolean;
}) {
  return (
    <div
      className={`group/cover relative overflow-hidden rounded-[26px] ${className}`}
      style={{ background: `linear-gradient(140deg, ${a} 0%, ${b} 100%)` }}
    >
      {/* layered ambient */}
      <div className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(90% 70% at 78% 22%, ${TONE_GLOW[tone]}, transparent 60%)` }} />
      <div
        className="absolute inset-0 opacity-[.35]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,255,255,.16) 0 1px, transparent 1px 46px), repeating-linear-gradient(0deg, rgba(255,255,255,.1) 0 1px, transparent 1px 46px)',
          maskImage: 'radial-gradient(75% 75% at 60% 40%, black, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(75% 75% at 60% 40%, black, transparent 78%)',
        }}
      />
      <div className="grain absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      {/* device */}
      <div
        className={`absolute ${tall ? 'right-[-6%] bottom-[-10%]' : 'right-[-4%] bottom-[-14%]'} transition-transform duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)] group-hover/cover:-translate-y-2 group-hover/cover:scale-[1.06]`}
      >
        <Device kind={kind} tone={tone} className={`${tall ? 'h-[19rem] w-[19rem]' : 'h-56 w-56'} drop-shadow-[0_30px_50px_rgba(0,0,0,.55)]`} />
      </div>

      {/* issue number watermark */}
      <span className="font-display absolute -top-5 left-3 text-[8rem] leading-none text-white/[.13] transition-transform duration-[900ms] group-hover/cover:-translate-y-1 sm:text-[10rem]">
        {num}
      </span>

      {label && (
        <span className="absolute top-5 left-5 rounded-full bg-black/35 px-3 py-1 text-[10px] font-medium tracking-[0.18em] text-white/85 uppercase backdrop-blur-sm">
          {label}
        </span>
      )}
    </div>
  );
}
