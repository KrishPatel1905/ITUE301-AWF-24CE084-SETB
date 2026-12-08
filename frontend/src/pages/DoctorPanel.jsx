import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Stethoscope,
  ArrowRight,
  Loader2,
  AlertCircle,
  Calendar,
  Clock,
  IndianRupee,
  Video,
  UserRound,
  Phone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const STATUS_COLORS = {
  booked: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe', dot: '#3b82f6' },
  'checked-in': { bg: '#f0fdfa', text: '#0f766e', border: '#99f6e4', dot: '#14b8a6' },
  'in-consultation': { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa', dot: '#f97316' },
  completed: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0', dot: '#22c55e' },
  cancelled: { bg: '#f8fafc', text: '#475569', border: '#cbd5e1', dot: '#94a3b8' },
};

const FILTER_TABS = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

function formatDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { token, role } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('All');

  useEffect(() => {
    if (role !== 'doctor') return;
    let active = true;

    async function fetchAll() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/appointments`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load appointments');
        if (active) setAppointments(data.appointments || []);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load appointments');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchAll();
    return () => {
      active = false;
    };
  }, [token, role]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleAdvanceStatus = async (id, nextStatus) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update status');
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: data.appointment.status } : a))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to cancel appointment');
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: data.appointment.status } : a))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const counts = {
    total: appointments.length,
    booked: appointments.filter((a) => a.status === 'booked').length,
    active: appointments.filter(
      (a) => a.status === 'checked-in' || a.status === 'in-consultation'
    ).length,
    completed: appointments.filter((a) => a.status === 'completed').length,
  };

  const filtered =
    activeTab === 'All'
      ? appointments
      : appointments.filter((a) => a.status === activeTab);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor Panel</h1>
          <p className="page-subtitle">
            Manage patient visit progression: booked → checked-in → in-consultation → completed.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Appointments</span>
          <span className="kpi-value">{counts.total}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Waiting / Booked</span>
          <span className="kpi-value kpi-blue">{counts.booked}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">In Progress</span>
          <span className="kpi-value kpi-orange">{counts.active}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Completed</span>
          <span className="kpi-value kpi-green">{counts.completed}</span>
        </div>
      </div>

      <div className="tab-bar">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading && (
        <div className="state-box">
          <Loader2 size={28} className="spin" />
          <p>Loading appointments...</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="card doctor-panel-card">
          <div className="doctor-panel-icon">
            <Stethoscope size={28} />
          </div>
          <h2>No Appointments</h2>
          <p>No appointments match this status filter.</p>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="appointments-grid">
          {filtered.map((appt) => {
            const next = NEXT_STATUS[appt.status];
            const statusStyle = STATUS_COLORS[appt.status] || STATUS_COLORS.booked;

            return (
              <article key={appt._id} className="appt-card">
                <div className="appt-card-header">
                  <div className="appt-id-group">
                    <span className="appt-no">{appt.appointmentNo}</span>
                    {appt.visitType === 'video' && (
                      <span className="video-tag">
                        <Video size={12} />
                        VIDEO
                      </span>
                    )}
                  </div>
                  <span
                    className="status-pill"
                    style={{
                      backgroundColor: statusStyle.bg,
                      color: statusStyle.text,
                      borderColor: statusStyle.border,
                    }}
                  >
                    <span className="status-dot" style={{ backgroundColor: statusStyle.dot }} />
                    {appt.status}
                  </span>
                </div>

                <div className="appt-doctor">
                  <div className="doctor-icon">
                    <UserRound size={18} />
                  </div>
                  <div>
                    <h3 className="doctor-name">{appt.patientId?.name || 'Patient'}</h3>
                    <p className="visit-label">
                      {appt.doctorId?.name || 'Doctor'}
                      {appt.patientId?.phone && (
                        <>
                          {' '}
                          • <Phone size={11} style={{ verticalAlign: 'middle' }} />{' '}
                          {appt.patientId.phone}
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="appt-details-grid">
                  <div className="detail-item">
                    <Calendar size={14} className="detail-icon" />
                    <span>{formatDate(appt.date)}</span>
                  </div>
                  <div className="detail-item">
                    <Clock size={14} className="detail-icon" />
                    <span>{appt.timeSlot}</span>
                  </div>
                  <div className="detail-item fee-item">
                    <IndianRupee size={14} className="detail-icon" />
                    <span>₹{appt.fee}</span>
                  </div>
                </div>

                {(next || (appt.status !== 'completed' && appt.status !== 'cancelled')) && (
                  <div className="appt-card-footer" style={{ display: 'flex', gap: '8px' }}>
                    {next && (
                      <button
                        type="button"
                        className="btn-primary btn-full"
                        onClick={() => handleAdvanceStatus(appt._id, next)}
                      >
                        <span>Move to {next}</span>
                        <ArrowRight size={15} />
                      </button>
                    )}
                    {appt.status !== 'completed' && appt.status !== 'cancelled' && (
                      <button
                        type="button"
                        className="btn-cancel-appt"
                        onClick={() => handleCancel(appt._id)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
