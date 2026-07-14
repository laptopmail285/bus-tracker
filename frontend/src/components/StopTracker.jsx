// Vertical "where is my bus" tracker - shows every stop on the route as a
// line of dots, fills in the ones the bus has already crossed, and shows a
// live bus marker sitting between the last-passed stop and the next stop.
import { getRouteProgress } from '../services/geo';

export default function StopTracker({ stops, busPosition }) {
  if (!stops || stops.length === 0) return null;

  const progress = busPosition ? getRouteProgress(stops, busPosition.lat, busPosition.lng) : null;

  return (
    <div className="px-6 py-4 bg-white">
      <p className="text-xs font-semibold text-gray-500 mb-3 tracking-wide uppercase">Route Progress</p>
      <div className="relative">
        {stops.map((stop, idx) => {
          const isPassed = progress ? idx <= progress.passedIndex : false;
          const isCurrentLeg = progress && idx === progress.passedIndex && progress.nextIndex !== progress.passedIndex;
          const isLast = idx === stops.length - 1;

          return (
            <div key={idx} className="relative flex items-start pb-6 last:pb-0">
              {/* connecting line */}
              {!isLast && (
                <div
                  className={`absolute left-[9px] top-5 w-0.5 h-full ${
                    isPassed ? 'bg-brand' : 'bg-gray-200'
                  }`}
                />
              )}

              {/* dot */}
              <div
                className={`relative z-10 w-5 h-5 rounded-full border-2 flex-shrink-0 ${
                  isPassed
                    ? 'bg-brand border-brand'
                    : 'bg-white border-gray-300'
                }`}
              >
                {isPassed && (
                  <svg viewBox="0 0 20 20" fill="white" className="w-3 h-3 m-auto">
                    <path d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" />
                  </svg>
                )}
              </div>

              {/* live bus marker riding this leg */}
              {isCurrentLeg && (
                <div
                  className="absolute left-0 z-20 flex items-center"
                  style={{ top: `calc(${Math.round(progress.ratio * 100)}% - 2px)` }}
                >
                  <span className="w-6 h-6 rounded-full bg-brand-dark text-white text-[10px] flex items-center justify-center shadow-md animate-pulse -ml-0.5">
                    🚌
                  </span>
                </div>
              )}

              <div className="ml-4 -mt-0.5">
                <p className={`text-sm font-medium ${isPassed ? 'text-gray-900' : 'text-gray-500'}`}>
                  {stop.name}
                </p>
                {isCurrentLeg && (
                  <p className="text-xs text-brand font-semibold mt-0.5">Bus is here now</p>
                )}
                {!progress && idx === 0 && (
                  <p className="text-xs text-gray-400 mt-0.5">Waiting for bus location...</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
