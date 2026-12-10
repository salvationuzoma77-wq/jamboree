import { useState } from 'react';
import { ArrowDown, Sparkles } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../data/sampleEvents';

interface HeroSectionProps {
  totalEvents: number;
  onExploreClick: () => void;
}

export function HeroSection({ totalEvents, onExploreClick }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Copy Column */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <p className="text-[13px] sm:text-sm font-semibold text-sky-700 tracking-wide">
            Oakridge High School · Student Activities
          </p>

          <h1 className="font-display mt-3 text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-slate-900 leading-[1.12] text-balance">
            Every game, club night, and showcase in one place.
          </h1>

          <p className="mt-4 text-slate-600 text-base sm:text-[17px] leading-[1.6] max-w-xl">
            Explore what is happening across Oakridge High this season. Filter by interest, RSVP
            with your Google account, and build your weekly campus schedule.
          </p>

          <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <span>Browse Events</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="text-sm text-slate-600 font-medium tabular-nums">
              {totalEvents} upcoming activities <span aria-hidden="true" className="text-amber-500 mx-0.5">·</span> 5 categories
            </span>
          </div>
        </div>

        {/* Right Visual Column */}
        <div className="lg:col-span-6 relative min-h-[220px] sm:min-h-[280px] lg:min-h-[360px] bg-gradient-to-br from-sky-100 via-sky-50 to-amber-50">
          {!imgFailed ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="African American high school students walking and laughing together across the sunlit Oakridge High campus courtyard"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white/90 border border-sky-200 flex items-center justify-center text-sky-600 shadow-xs">
                <Sparkles className="w-7 h-7" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-lg font-bold text-slate-800">
                Oakridge High Campus
              </p>
              <p className="text-sm text-slate-600">Sports · Clubs · Competitions · Arts · Academic</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
