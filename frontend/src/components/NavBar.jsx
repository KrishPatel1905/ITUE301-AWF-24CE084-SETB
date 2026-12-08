import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, ClipboardList, LogOut, Stethoscope, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, user, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'} className="brand">
          <span className="brand-icon">
            <Activity size={20} strokeWidth={2.5} />
          </span>
          <span className="brand-text">
            Medi<span className="brand-accent">Slot</span>
          </span>
        </Link>

        {token ? (
          <nav className="nav-links">
            {role !== 'doctor' && (
              <>
                <Link
                  to="/book"
                  className={`nav-link ${isActive('/book') ? 'active' : ''}`}
                >
                  <CalendarPlus size={16} />
                  <span>Book Appointment</span>
                </Link>
                <Link
                  to="/my-appointments"
                  className={`nav-link ${isActive('/my-appointments') ? 'active' : ''}`}
                >
                  <ClipboardList size={16} />
                  <span>My Appointments</span>
                </Link>
              </>
            )}
            {role === 'doctor' && (
              <Link
                to="/doctor"
                className={`nav-link ${isActive('/doctor') ? 'active' : ''}`}
              >
                <Stethoscope size={16} />
                <span>Doctor Panel</span>
              </Link>
            )}
          </nav>
        ) : (
          <nav className="nav-links">
            <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
              Sign In
            </Link>
          </nav>
        )}

        {token && (
          <div className="nav-user">
            <div className="user-chip">
              <span className="user-avatar">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </span>
              <div className="user-meta">
                <span className="user-name">{user?.name || 'User'}</span>
                <span className="user-role">{role || 'patient'}</span>
              </div>
            </div>
            <button type="button" onClick={handleLogout} className="btn-logout" title="Sign out">
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
