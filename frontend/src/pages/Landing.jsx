import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white px-6">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-brand-dark mb-2">Rural Bus Tracker</h1>
        <p className="text-gray-500">Live bus tracking for fixed rural routes</p>
      </div>

      <div className="w-full max-w-sm space-y-4">
        <Link
          to="/driver/login"
          className="block w-full text-center bg-brand text-white font-semibold py-4 rounded-xl shadow hover:bg-brand-dark transition"
        >
          🚌 Driver Login
        </Link>

        <Link
          to="/passenger"
          className="block w-full text-center bg-white border-2 border-brand text-brand font-semibold py-4 rounded-xl shadow hover:bg-blue-50 transition"
        >
          🧑‍🤝‍🧑 Passenger — Track a Bus
        </Link>
      </div>

      <p className="text-xs text-gray-400 mt-10 text-center max-w-xs">
        Testing build. Passenger tracking does not require login — just pick your route.
      </p>
    </div>
  );
}
