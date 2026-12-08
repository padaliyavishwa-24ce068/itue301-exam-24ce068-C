import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    const fetchHubs = async () => {
      const res = await apiRequest('/api/v1/hubs');
      if (res.ok && Array.isArray(res.data.hubs)) {
        setHubs(res.data.hubs);
      }
    };
    fetchHubs();
  }, [role]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleToggleHub = async (hubId) => {
    setError('');
    setFeedback('');
    const res = await apiRequest(`/api/v1/hubs/${hubId}`, {
      method: 'PATCH',
      token,
    });
    if (res.status === 401) {
      logout();
      navigate('/');
      return;
    }
    if (!res.ok) {
      setError(res.data.message || 'Failed to toggle hub status.');
      return;
    }
    setHubs((prev) => prev.map((h) => (h._id === hubId ? res.data.hub : h)));
    setFeedback(`Updated operational status for ${res.data.hub.name} (cache invalidated).`);
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!parcelId.trim()) {
      setError('Please enter a parcel tracking ID.');
      return;
    }

    const res = await apiRequest(`/api/v1/parcels/${parcelId.trim()}/status`, {
      method: 'PATCH',
      token,
      body: { status: nextStatus },
    });

    if (res.status === 401) {
      logout();
      navigate('/');
      return;
    }

    if (!res.ok) {
      setError(res.data.message || 'Failed to update parcel status.');
      return;
    }

    setFeedback(
      `Parcel ${res.data.parcel.trackingId} moved to "${res.data.parcel.status}".`
    );
    setParcelId('');
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Agent Panel</h1>
          <p className="muted">
            Delivery agent workspace for advancing parcel status and managing dispatch hubs.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="agent-grid">
        <div className="card">
          <h2>Parcel Status Updates</h2>
          <p className="muted">
            Placeholder dispatch queue: advance a parcel step-by-step along the delivery flow (booked → in-transit → out-for-delivery → delivered).
          </p>
          <form onSubmit={handleStatusUpdate} className="form">
            <div className="form-group">
              <label htmlFor="parcelId">Parcel Tracking ID</label>
              <input
                id="parcelId"
                type="text"
                value={parcelId}
                onChange={(e) => setParcelId(e.target.value)}
                placeholder="e.g. SP17967195160243116"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="nextStatus">Next Status</label>
              <select
                id="nextStatus"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                {STATUS_FLOW.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary">
              Update Parcel Status
            </button>
          </form>
        </div>

        <div className="card">
          <h2>Hub Operational Controls</h2>
          <p className="muted">Toggling a hub invalidates the hubs:all server cache.</p>
          <div className="hub-list">
            {hubs.map((hub) => (
              <div key={hub._id} className="hub-row">
                <div>
                  <strong>{hub.name}</strong>
                  <div className="muted">
                    {hub.city} ({hub.pincode})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleHub(hub._id)}
                  className={`btn btn-sm ${hub.isOperational ? 'btn-outline' : 'btn-primary'}`}
                >
                  {hub.isOperational ? 'Operational (Disable)' : 'Offline (Enable)'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
