import { useEffect, useState } from 'react';
import { CalendarPlus, CheckCircle2, AlertCircle, Video, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  useEffect(() => {
    let active = true;
    async function fetchDoctors() {
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.doctors || [];
        if (active) {
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable !== false);
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          } else if (list.length > 0) {
            setDoctorId(list[0]._id);
          }
        }
      } catch {
        if (active) setError('Unable to load doctors list.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }
    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render from selected doctor and visitType (not stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const baseFee = selectedDoctor ? Number(selectedDoctor.consultationFee) : 0;
  const payableFee =
    selectedDoctor == null
      ? 0
      : visitType === 'video'
        ? Math.round(baseFee * 0.8)
        : baseFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not book appointment.');
      }

      const apptNo = data.appointment?.appointmentNo || data.appointmentNo;
      setBookedNo(apptNo || 'Confirmed');
    } catch (err) {
      setError(err.message || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p className="page-subtitle">
            Select your specialist, preferred slot, and consultation mode.
          </p>
        </div>
      </div>

      <div className="booking-layout">
        <form onSubmit={handleSubmit} className="card form-card">
          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {bookedNo && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={18} />
              <div>
                <strong>Appointment Confirmed!</strong> Your appointment number is{' '}
                <span className="mono-badge">{bookedNo}</span>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="doctor">Select Doctor</label>
            <select
              id="doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              disabled={loadingDoctors}
              required
            >
              {loadingDoctors && <option value="">Loading doctors...</option>}
              {!loadingDoctors && doctors.length === 0 && (
                <option value="">No doctors available</option>
              )}
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id} disabled={doc.isAvailable === false}>
                  {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                  {doc.isAvailable === false ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="date">Appointment Date</label>
              <input
                id="date"
                type="date"
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="timeSlot">Time Slot</label>
              <select
                id="timeSlot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Visit Type</label>
            <div className="visit-type-toggle">
              <button
                type="button"
                className={`toggle-option ${visitType === 'in-person' ? 'selected' : ''}`}
                onClick={() => setVisitType('in-person')}
              >
                <Building2 size={18} />
                <div>
                  <span className="toggle-title">In-Person</span>
                  <span className="toggle-sub">Standard clinic visit</span>
                </div>
              </button>
              <button
                type="button"
                className={`toggle-option ${visitType === 'video' ? 'selected' : ''}`}
                onClick={() => setVisitType('video')}
              >
                <Video size={18} />
                <div>
                  <span className="toggle-title">Video Call</span>
                  <span className="toggle-sub">20% discount applied</span>
                </div>
              </button>
            </div>
          </div>

          <div className="fee-banner">
            <span>Payable fee: ₹{payableFee}</span>
            {visitType === 'video' && selectedDoctor && (
              <span className="fee-discount-note">20% video discount applied</span>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary btn-full"
            disabled={submitting || !doctorId}
          >
            <CalendarPlus size={18} />
            <span>{submitting ? 'Booking...' : 'Confirm Appointment'}</span>
          </button>
        </form>

        <aside className="card info-card">
          <h3>Clinic Guidelines</h3>
          <ul className="guideline-list">
            <li>Morning consultation hours run from 09:00 to 12:30 in 30-minute slots.</li>
            <li>Video consultations are billed at 80% of the doctor&apos;s standard fee.</li>
            <li>Each slot is exclusive — double bookings are prevented automatically.</li>
            <li>You can cancel any booked appointment from My Appointments.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
