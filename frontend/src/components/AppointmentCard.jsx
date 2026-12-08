import { Calendar, Clock, Video, UserRound, IndianRupee, XCircle } from 'lucide-react';

const STATUS_COLORS = {
  booked: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe', dot: '#3b82f6' },
  'checked-in': { bg: '#f0fdfa', text: '#0f766e', border: '#99f6e4', dot: '#14b8a6' },
  'in-consultation': { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa', dot: '#f97316' },
  completed: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0', dot: '#22c55e' },
  cancelled: { bg: '#f8fafc', text: '#475569', border: '#cbd5e1', dot: '#94a3b8' },
};

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusStyle = STATUS_COLORS[status] || STATUS_COLORS.booked;

  return (
    <article className="appt-card">
      <div className="appt-card-header">
        <div className="appt-id-group">
          <span className="appt-no">{appointmentNo}</span>
          {visitType === 'video' && (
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
          {status}
        </span>
      </div>

      <div className="appt-doctor">
        <div className="doctor-icon">
          <UserRound size={18} />
        </div>
        <div>
          <h3 className="doctor-name">{doctorName}</h3>
          <p className="visit-label">
            {visitType === 'video' ? 'Video Consultation' : 'In-Person Clinic Visit'}
          </p>
        </div>
      </div>

      <div className="appt-details-grid">
        <div className="detail-item">
          <Calendar size={14} className="detail-icon" />
          <span>{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="detail-item">
          <Clock size={14} className="detail-icon" />
          <span>{timeSlot}</span>
        </div>
        <div className="detail-item fee-item">
          <IndianRupee size={14} className="detail-icon" />
          <span>₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appt-card-footer">
          <button
            type="button"
            className="btn-cancel-appt"
            onClick={() => onCancel(appointmentNo)}
          >
            <XCircle size={15} />
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
