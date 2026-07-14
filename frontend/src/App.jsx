import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import DriverLogin from './pages/DriverLogin';
import DriverDashboard from './pages/DriverDashboard';
import CreateRoute from './pages/CreateRoute';
import PassengerHome from './pages/PassengerHome';
import PassengerTrack from './pages/PassengerTrack';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/driver/login" element={<DriverLogin />} />
      <Route path="/driver/dashboard" element={<DriverDashboard />} />
      <Route path="/driver/create-route" element={<CreateRoute />} />
      <Route path="/passenger" element={<PassengerHome />} />
      <Route path="/passenger/track/:tripId" element={<PassengerTrack />} />
      <Route path="*" element={<Landing />} />
    </Routes>
  );
}
