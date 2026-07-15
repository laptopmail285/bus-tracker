import { computeRouteProgress, haversineDistanceKm, estimateEtaMinutes } from '../services/geo';

const ROW_HEIGHT = 64; // px, must match the fixed row height used below

export default function RouteTrack({ stops, busPosition }) {
  if (!stops || stops.length < 2) {
    return <p className="text-sm text-gray-400">Route has no stops to show.</p>;
  }

  const progress = busPosition ? computeRouteProgress(stops, busPosition.lat, busPosition.lng) : null;

  // Continuous position along the whole route, e.g. 1.35 means "35% of the way
  // from stop 1 to stop 2". Used to place the bus marker and to mark completed stops.
  const continuousPosition = progress ? progress.segmentIndex + progress.progress : null;

  const trackHeight = (stops.length - 1) * ROW_HEIGHT;
  const busTop = continuousPosition !== null ? continuousPosition * ROW_HEIGHT : null;

  return (
    <div className="relative pl-2" style={{ minHeight: stops.length * ROW_HEIGHT }}>
      {/* Base vertical line */}
      <div
        className="absolute left-[19px] top-[10px] w-1 bg-gray-200 rounded-full"
        style={{ height: trackHeight }}
      />

      {/* Completed portion of the line, in brand blue */}
      {continuousPosition !== null && (
        <div
          className="absolute left-[19px] top-[10px] w-1 bg-brand rounded-full transition-all duration-1000"
          style={{ height: Math.min(continuousPosition, stops.length - 1) * ROW_HEIGHT }}
        />
      )}

      {/* Live bus marker */}
      {busTop !== null && (
        <div
          className="absolute left-0 z-10 transition-all duration-1000 ease-linear"
          style={{ top: busTop }}
          title="Bus is here"
        >
          <div className="w-10 h-10 -ml-[6px] -mt-[10px] rounded-full bg-red-500 border-4 border-white shadow-lg flex items-center justify-center text-white text-lg animate-pulse">
            🚌
          </div>
        </div>
      )}

      {/* Stops */}
      {stops.map((stop, idx) => {
        const isPassed = continuousPosition !== null && idx < continuousPosition - 0.02;
        const isCurrentOrNext =
          continuousPosition !== null && idx >= Math.floor(continuousPosition) && idx <= Math.ceil(continuousPosition);

        let distanceLabel = null;
        if (busPosition && isCurrentOrNext && idx > continuousPosition) {
          const distKm = haversineDistanceKm(busPosition.lat, busPosition.lng, stop.lat, stop.lng);
          const etaMin = estimateEtaMinutes(distKm);
          distanceLabel = `${etaMin} min · ${distKm.toFixed(1)} km`;
        }

        return (
          <div key={idx} className="relative flex items-center" style={{ height: ROW_HEIGHT }}>
            <div
              className={`w-5 h-5 rounded-full border-4 z-[5] flex-shrink-0 ${
                isPassed
                  ? 'bg-brand border-brand'
                  : isCurrentOrNext
                  ? 'bg-white border-brand'
                  : 'bg-white border-gray-300'
              }`}
            />
            <div className="ml-4">
              <p className={`text-sm font-medium ${isPassed ? 'text-gray-400' : 'text-gray-800'}`}>
                {stop.name}
              </p>
              {distanceLabel && <p className="text-xs text-brand font-semibold">{distanceLabel} away</p>}
              {isPassed && <p className="text-xs text-gray-400">Passed</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
