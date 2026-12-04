import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import MapView from '../components/MapView.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { categoryLabel } from '../utils/categories.js';
import {
  cityFromAddress,
  combineDateAndTime,
  dateInputValue,
  formatHours,
  formatPrice,
} from '../utils/format.js';

export default function SpaceDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [space, setSpace] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState(0);
  const [startDate, setStartDate] = useState(dateInputValue(1));
  const [endDate, setEndDate] = useState(dateInputValue(1));
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('21:00');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    api
      .get(`/spaces/${id}`)
      .then((response) => {
        if (!ignore) {
          setSpace(response.data);
          setPhoto(0);
        }
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err, 'This space could not be loaded.'));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  const quote = useMemo(() => {
    const start = combineDateAndTime(startDate, startTime);
    const end = combineDateAndTime(endDate, endTime);
    const valid = !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end - start >= 60 * 60 * 1000 && end - start <= 24 * 60 * 60 * 1000;
    const hours = valid ? (end - start) / (60 * 60 * 1000) : 0;
    const total = space ? hours * space.pricePerHour : 0;
    return { valid, hours, total, start, end };
  }, [startDate, endDate, startTime, endTime, space]);

  async function handleBook(event) {
    event.preventDefault();
    if (!space || !quote.valid) return;
    setSubmitting(true);
    setFormError('');
    try {
      const { data } = await api.post('/bookings', {
        spaceId: space._id,
        startTime: quote.start.toISOString(),
        endTime: quote.end.toISOString(),
      });
      window.location.assign(data.checkoutUrl);
    } catch (err) {
      setFormError(getErrorMessage(err, 'The booking could not be started.'));
      setSubmitting(false);
    }
  }

  if (loading) return <p className="page-status">Loading the room…</p>;
  if (error || !space) {
    return (
      <section className="page narrow">
        <h1>Space unavailable</h1>
        <p className="alert">{error || 'Space not found.'}</p>
        <Link to="/" className="btn btn-ghost">Back to the map</Link>
      </section>
    );
  }

  const [lng, lat] = space.location.coordinates;
  const cover = space.images?.[photo] || space.images?.[0];
  const ownsSpace = user && space.host && String(space.host._id || space.host) === String(user._id);

  return (
    <article className="page detail">
      {params.get('booking') === 'cancelled' ? (
        <p className="alert">
          Checkout was cancelled. An unfinished booking only holds the slot for 30 minutes.
        </p>
      ) : null}

      <div className="detail-layout">
        <div>
          <p className="eyebrow">{categoryLabel(space.category)}</p>
          <h1>{space.title}</h1>
          <p className="city-line detail-city">
            <MapPin size={16} aria-hidden />
            {space.address}
            <span>· {cityFromAddress(space.address)}</span>
          </p>

          <div className="gallery">
            {cover ? <img src={cover} alt={space.title} /> : <div className="media-fallback">StageSpot</div>}
          </div>
          {space.images?.length > 1 ? (
            <div className="thumbs">
              {space.images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  className={index === photo ? 'thumb active' : 'thumb'}
                  onClick={() => setPhoto(index)}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          ) : null}

          <div className="prose">
            <p>{space.description}</p>
          </div>

          {space.equipment?.length ? (
            <>
              <h2>In the room</h2>
              <ul className="chip-list">
                {space.equipment.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ) : null}

          <h2>Where it is</h2>
          <MapView
            spaces={[space]}
            focus={{ lat, lng, zoom: 14 }}
          />
          <p className="fine-print">Hosted by {space.host?.name || 'a StageSpot host'}.</p>
        </div>

        <aside className="ticket">
          <p className="ticket-price">
            {formatPrice(space.pricePerHour)}
            <span> / hour</span>
          </p>
          <form onSubmit={handleBook} className="stack-form">
            <label>
              Starts
              <div className="split-fields">
                <input type="date" value={startDate} onChange={(event) => {
                  setStartDate(event.target.value);
                  if (endDate < event.target.value) setEndDate(event.target.value);
                }} required />
                <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required />
              </div>
            </label>
            <label>
              Ends
              <div className="split-fields">
                <input type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} required />
                <input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} required />
              </div>
            </label>

            <div className="quote">
              {quote.valid ? (
                <p>
                  {formatHours(quote.hours)} × {formatPrice(space.pricePerHour)}
                  <strong>{formatPrice(quote.total)}</strong>
                </p>
              ) : (
                <p>Choose at least 1 hour and at most 24.</p>
              )}
            </div>

            {formError ? <p className="alert">{formError}</p> : null}

            {!user ? (
              <Link to="/login" state={{ from: `/spaces/${space._id}` }} className="btn btn-primary">
                Log in to book
              </Link>
            ) : ownsSpace ? (
              <p className="fine-print">This is your listing, so the booking button stays off.</p>
            ) : (
              <button className="btn btn-primary" type="submit" disabled={!quote.valid || submitting}>
                {submitting ? 'Starting checkout…' : 'Continue to checkout'}
              </button>
            )}
          </form>
          <p className="fine-print">
            You get a 4-digit door PIN after the booking is confirmed. Without a Stripe key the app confirms it locally.
          </p>
        </aside>
      </div>
    </article>
  );
}
