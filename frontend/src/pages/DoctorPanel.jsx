import { Navigate } from 'react-router-dom';
import { Stethoscope, ClipboardCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { role } = useAuth();

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor Panel</h1>
          <p className="page-subtitle">
            Manage patient visit progression and clinic availability.
          </p>
        </div>
      </div>

      <div className="card doctor-panel-card">
        <div className="doctor-panel-icon">
          <Stethoscope size={28} />
        </div>
        <h2>Patient Status Updates</h2>
        <p>
          Move checked-in patients forward through{' '}
          <strong>booked → checked-in → in-consultation → completed</strong>.
        </p>
        <div className="placeholder-box">
          <ClipboardCheck size={20} />
          <span>Status update controls will connect to PATCH /api/v1/appointments/:id/status.</span>
        </div>
      </div>
    </div>
  );
}
