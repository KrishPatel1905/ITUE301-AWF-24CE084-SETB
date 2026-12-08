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
  Search,
  CheckCircle2,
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
  const { token, role, user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [visitFilter, setVisitFilter] = useState('All');
  const [onlyMine, setOnlyMine] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);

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

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleAdvanceStatus = async (id, nextStatus) => {
    setActionId(id);
    setError('');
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
      showToast(`Appointment moved to ${data.appointment.status}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  };

  const handleCancel = async (id) => {
    setActionId(id);
    setError('');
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
      setConfirmCancelId(null);
      showToast('Appointment cancelled');
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  };

  const scopedAppointments = onlyMine && user?.name
    ? appointments.filter((a) => a.doctorId?.name === user.name)
    : appointments;

  const counts = {
    total: scopedAppointments.length,
    booked: scopedAppointments.filter((a) => a.status === 'booked').length,
    active: scopedAppointments.filter(
      (a) => a.status === 'checked-in' || a.status === 'in-consultation'
    ).length,
    completed: scopedAppointments.filter((a) => a.status === 'completed').length,
    cancelled: scopedAppointments.filter((a) => a.status === 'cancelled').length,
  };

  const tabCounts = {
    All: scopedAppointments.length,
    booked: counts.booked,
    'checked-in': scopedAppointments.filter((a) => a.status === 'checked-in').length,
    'in-consultation': scopedAppointments.filter((a) => a.status === 'in-consultation').length,
    completed: counts.completed,
    cancelled: counts.cancelled,
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = scopedAppointments.filter((a) => {
    if (activeTab !== 'All' && a.status !== activeTab) return false;
    if (visitFilter !== 'All' && (a.visitType || 'in-clinic') !== visitFilter) return false;
    if (q) {
      const hay = [
        a.appointmentNo,
        a.patientId?.name,
        a.patientId?.phone,
        a.doctorId?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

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
        <div className="kpi-card">
          <span className="kpi-label">Cancelled</span>
          <span className="kpi-value" style={{ color: '#64748b' }}>{counts.cancelled}</span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '10px',
          alignItems: 'center',
          marginBottom: '14px',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94a3b8',
            }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search patient, phone, or ID..."
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.875rem',
              backgroundColor: '#fff',
            }}
          />
        </div>

        <select
          value={visitFilter}
          onChange={(e) => setVisitFilter(e.target.value)}
          aria-label="Filter by visit type"
          style={{
            padding: '8px 12px',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            fontSize: '0.875rem',
            backgroundColor: '#fff',
            color: '#334155',
          }}
        >
          <option value="All">All Visit Types</option>
          <option value="in-clinic">In-Clinic</option>
          <option value="video">Video</option>
        </select>

        {user?.name && (
          <button
            type="button"
            className={`tab-btn ${onlyMine ? 'active' : ''}`}
            onClick={() => setOnlyMine((v) => !v)}
          >
            {onlyMine ? 'My Appointments' : 'All Doctors'}
          </button>
        )}
      </div>

      <div className="tab-bar">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab} ({tabCounts[tab] ?? 0})
          </button>
        ))}
      </div>

      {toast && (
        <div
          className="alert"
          role="status"
          style={{
            backgroundColor: '#f0fdf4',
            color: '#15803d',
            border: '1px solid #bbf7d0',
            marginBottom: '16px',
          }}
        >
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}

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
                    {confirmCancelId === appt._id ? (
                      <>
                        <button
                          type="button"
                          className="btn-cancel-appt"
                          style={{ flex: 1 }}
                          disabled={actionId === appt._id}
                          onClick={() => handleCancel(appt._id)}
                        >
                          {actionId === appt._id ? (
                            <Loader2 size={14} className="spin" />
                          ) : (
                            'Confirm Cancel'
                          )}
                        </button>
                        <button
                          type="button"
                          className="tab-btn"
                          disabled={actionId === appt._id}
                          onClick={() => setConfirmCancelId(null)}
                        >
                          Keep
                        </button>
                      </>
                    ) : (
                      <>
                        {next && (
                          <button
                            type="button"
                            className="btn-primary btn-full"
                            disabled={actionId === appt._id}
                            onClick={() => handleAdvanceStatus(appt._id, next)}
                          >
                            {actionId === appt._id ? (
                              <Loader2 size={15} className="spin" />
                            ) : (
                              <>
                                <span>Move to {next}</span>
                                <ArrowRight size={15} />
                              </>
                            )}
                          </button>
                        )}
                        {appt.status !== 'completed' && appt.status !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn-cancel-appt"
                            disabled={actionId === appt._id}
                            onClick={() => setConfirmCancelId(appt._id)}
                          >
                            Cancel
                          </button>
                        )}
                      </>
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
