import React from 'react';
import overscrollHorizonArtUrl from '../assets/images/overscroll_horizon_art_1798198742190.jpg';

export interface BottomOverscrollSanctuaryProps {
  /** Match light or dark UI theme for surrounding whitespace & caption */
  isLight?: boolean;
  /** Compact framing for side drawers and embedded settings panels */
  compact?: boolean;
  /** Optional minimum height override (Tailwind class) */
  minHeightClass?: string;
  /** Optional test ID */
  testId?: string;
}

/**
 * Serene bottom overscroll space populated with a minimalist astronomical horizon plate.
 * Guarantees the final UI content block can always be scrolled up to the top of the viewport.
 * Intentionally omits `data-scrub-section` so it never adds phantom stops to section index bars.
 */
export const BottomOverscrollSanctuary: React.FC<BottomOverscrollSanctuaryProps> = ({
  isLight = false,
  compact = false,
  minHeightClass,
  testId,
}) => {
  const heightCls = minHeightClass ?? (compact ? 'min-h-[82%]' : 'min-h-[84%]');

  return (
    <div
      data-testid={testId}
      data-overscroll-sanctuary="true"
      aria-hidden="true"
      className={`shrink-0 w-full ${heightCls} select-none pointer-events-none flex flex-col items-center justify-start ${
        compact ? 'px-4 pt-10 pb-16 gap-3.5' : 'px-6 pt-16 sm:pt-20 pb-24 gap-5'
      }`}
    >
      {/* Quiet top horizon rule separating real UI content from overscroll breathing space */}
      <div className="w-full max-w-md flex items-center gap-3">
        <div
          className={`flex-1 h-px ${
            isLight
              ? 'bg-gradient-to-r from-transparent to-slate-300/90'
              : 'bg-gradient-to-r from-transparent to-slate-700/70'
          }`}
        />
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            isLight ? 'bg-amber-600/50' : 'bg-amber-400/55'
          }`}
        />
        <div
          className={`flex-1 h-px ${
            isLight
              ? 'bg-gradient-to-l from-transparent to-slate-300/90'
              : 'bg-gradient-to-l from-transparent to-slate-700/70'
          }`}
        />
      </div>

      {/* Minimalist astronomical horizon illustration framed cleanly without outer matte borders */}
      <figure
        className={`w-full ${
          compact ? 'max-w-[340px]' : 'max-w-[560px]'
        } flex flex-col items-center gap-3`}
      >
        <div
          className={`w-full rounded-xs border transition-colors ${
            isLight
              ? 'bg-white border-slate-300/90 p-1.5 shadow-sm'
              : 'bg-[#060a14] border-slate-800/70 p-0.5'
          }`}
        >
          <div className="relative w-full aspect-[16/9] overflow-hidden rounded-[1px] bg-[#060c18]">
            <img
              src={overscrollHorizonArtUrl}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="w-full h-full object-cover object-[50%_44%] scale-[1.27]"
            />
            {!isLight && (
              <div className="absolute inset-0 bg-gradient-to-t from-[#050810]/45 via-transparent to-[#050810]/20" />
            )}
          </div>
        </div>

        <figcaption
          className={`flex items-center gap-2.5 text-[10px] tracking-[0.26em] uppercase font-mono-tabular ${
            isLight ? 'text-slate-400' : 'text-slate-500/85'
          }`}
        >
          <span className="h-px w-4 bg-current opacity-50" />
          <span>观测余白 · HORIZON</span>
          <span className="h-px w-4 bg-current opacity-50" />
        </figcaption>
      </figure>
    </div>
  );
};
