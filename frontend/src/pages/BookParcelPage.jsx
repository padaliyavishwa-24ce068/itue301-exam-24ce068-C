import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    let active = true;

    const loadHubs = async () => {
      setHubsLoading(true);
      try {
        const res = await apiRequest('/api/v1/hubs');
        if (active && res.ok && Array.isArray(res.data.hubs)) {
          setHubs(res.data.hubs);
          const firstOperational = res.data.hubs.find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          } else if (res.data.hubs.length > 0) {
            setOriginHubId(res.data.hubs[0]._id);
          }
        }
      } catch {
        if (active) {
          setError('Unable to load dispatch hubs.');
        }
      } finally {
        if (active) {
          setHubsLoading(false);
        }
      }
    };

    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived directly during render from controlled state (not stored in separate state)
  const numericWeight = parseFloat(weightKg);
  const estimatedCharge =
    !Number.isNaN(numericWeight) && numericWeight > 0
      ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }
    if (!destinationCity.trim()) {
      setError('Destination city is required.');
      return;
    }
    if (Number.isNaN(numericWeight) || numericWeight < 0.1 || numericWeight > 30) {
      setError('Weight must be a number between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!res.ok) {
        setError(res.data.message || 'Failed to book parcel.');
        return;
      }

      const trackingId = res.data.trackingId || res.data.parcel?.trackingId;
      setBookedTrackingId(trackingId);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch {
      setError('Network error while booking parcel. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="muted">Enter shipment details to calculate charges and book dispatch.</p>

        {error && <div className="alert alert-error">{error}</div>}
        {bookedTrackingId && (
          <div className="alert alert-success">
            Parcel booked successfully! Your Tracking ID: <strong>{bookedTrackingId}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label htmlFor="originHubId">Origin Hub</label>
            <select
              id="originHubId"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading}
              required
            >
              {hubsLoading ? (
                <option value="">Loading hubs...</option>
              ) : (
                hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} - {hub.city} ({hub.pincode})
                    {hub.isOperational ? '' : ' [Not Operational]'}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="weightKg">Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5x)</option>
              </select>
            </div>
          </div>

          <div className="estimate-box">
            <span>Estimated charge: ₹{estimatedCharge}</span>
            <small className="muted">
              Formula: ₹50 + ₹20 × weight (×1.5 for express, rounded)
            </small>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Booking Parcel...' : 'Book Parcel'}
          </button>
        </form>
      </div>
    </section>
  );
}
