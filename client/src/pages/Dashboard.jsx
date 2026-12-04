import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { categoryLabel } from '../utils/categories.js';
import { cityFromAddress, formatPrice, formatWhen } from '../utils/format.js';

export default function Dashboard() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const search = params.toString();
  const [bookings, setBookings] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [listError, setListError] = useState('');
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const requests = [api.get('/bookings/my-bookings')];
      if (user.role === 'HOST') requests.push(api.get('/spaces/mine'));
      const [bookingResponse, spaceResponse] = await Promise.all(requests);
      setBookings(bookingResponse.data);
      setSpaces(spaceResponse?.data || []);
      setListError('');
    } catch (err) {
      setListError(getErrorMessage(err, 'The dashboard could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const current = new URLSearchParams(search);
    const bookingId = current.get('booking');
    const sessionId = current.get('session_id');
    const demo = current.get('demo');
    if (!bookingId || (!sessionId && demo !== '1')) return undefined;

    let ignore = false;

    api
      .post(`/bookings/confirm/${bookingId}`, { sessionId })
      .then(() => {
        if (ignore) return undefined;
        setBanner('Booking confirmed. The door PIN is on the reservation below.');
        return load();
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err, 'The booking could not be confirmed.'));
      })
      .finally(() => {
        if (!ignore) navigate('/dashboard', { replace: true });
      });

    return () => {
      ignore = true;
    };
  }, [search, load, navigate]);

  async function cancel(id) {
    setError('');
    try {
      await api.post(`/bookings/${id}/cancel`);
      await load();
    } catch (err) {
      setListError(getErrorMessage(err, 'The booking could not be cancelled.'));
    }
  }

  const isHost = user.role === 'HOST';

  return (
    <section className="page">
      <p className="eyebrow">{isHost ? 'Host' : 'Artist'}</p>
      <h1>{isHost ? 'Your rooms' : 'Your bookings'}</h1>
      <p className="lede">
        {isHost
          ? 'Spaces you have published, and the reservations placed on them.'
          : 'Confirmed bookings include a 4-digit PIN for the door.'}
      </p>

      {banner ? <p className="banner">{banner}</p> : null}
      {error ? <p className="alert">{error}</p> : null}
      {listError ? <p className="alert">{listError}</p> : null}
      {loading ? <p className="page-status">Loading…</p> : null}

      {isHost ? (
        <>
          <div className="section-row">
            <h2>Listings</h2>
            <Link to="/list-a-space" className="btn btn-primary">List a space</Link>
          </div>
          {spaces.length === 0 && !loading ? (
            <p className="empty">You have not published a room yet.</p>
          ) : (
            <div className="listing-grid">
              {spaces.map((space) => (
                <Link key={space._id} to={`/spaces/${space._id}`} className="listing">
                  {space.images?.[0] ? <img src={space.images[0]} alt="" /> : <span className="media-fallback">StageSpot</span>}
                  <div>
                    <strong>{space.title}</strong>
                    <span>{categoryLabel(space.category)} · {cityFromAddress(space.address)}</span>
                    <span>{formatPrice(space.pricePerHour)} / hour</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
          <h2>Reservations on your rooms</h2>
        </>
      ) : null}

      {!loading && bookings.length === 0 ? (
        <p className="empty">
          {isHost ? 'No one has booked your rooms yet.' : 'No bookings yet.'}{' '}
          {!isHost ? <Link to="/">Find a room</Link> : null}
        </p>
      ) : null}

      <ul className="booking-list">
        {bookings.map((booking) => {
          const mine = String(booking.user?._id || booking.user) === String(user._id);
          return (
            <li key={booking._id} className="booking">
              <div>
                <p className="eyebrow">{booking.status}</p>
                <h3>
                  {booking.space?._id ? (
                    <Link to={`/spaces/${booking.space._id}`}>{booking.space.title}</Link>
                  ) : (
                    'Removed space'
                  )}
                </h3>
                <p>
                  {formatWhen(booking.startTime)} – {formatWhen(booking.endTime)}
                </p>
                <p className="fine-print">
                  {formatPrice(booking.totalPrice)}
                  {isHost && booking.user?.name ? ` · ${booking.user.name}` : ''}
                </p>
              </div>
              <div className="booking-side">
                {booking.status === 'CONFIRMED' && booking.accessCode ? (
                  <p className="pin">
                    <span>Door PIN</span>
                    {booking.accessCode}
                  </p>
                ) : null}
                {mine && booking.status !== 'CANCELLED' ? (
                  <button type="button" className="btn btn-ghost" onClick={() => cancel(booking._id)}>
                    Cancel
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {bookings.some((booking) => booking.status === 'CONFIRMED') ? (
        <p className="fine-print">Cancelling frees the slot. A Stripe payment is not refunded automatically.</p>
      ) : null}
    </section>
  );
}
