import { useEffect, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import AiSearchBar from '../components/AiSearchBar.jsx';
import MapView from '../components/MapView.jsx';
import SpaceCard from '../components/SpaceCard.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { CATEGORIES, CITIES } from '../utils/categories.js';

export default function Home() {
  const [category, setCategory] = useState('');
  const [origin, setOrigin] = useState(null);
  const [distance, setDistance] = useState('25');
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('browse');
  const [aiQuery, setAiQuery] = useState('');
  const [aiNote, setAiNote] = useState('');

  useEffect(() => {
    if (mode !== 'browse') return undefined;

    let ignore = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (category) params.category = category;
        if (origin) {
          params.lat = origin.lat;
          params.lng = origin.lng;
          params.distance = distance;
        }
        const { data } = await api.get('/spaces', { params });
        if (!ignore) setSpaces(data);
      } catch (err) {
        if (!ignore) {
          setSpaces([]);
          setError(getErrorMessage(err, 'Could not load spaces. Is the API running?'));
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [category, origin, distance, mode]);

  async function handleAiSearch(prompt) {
    setMode('ai');
    setAiQuery(prompt);
    setSearching(true);
    setError('');
    setAiNote('');
    try {
      const { data } = await api.post('/ai/match', { prompt });
      setSpaces(data.matches.map((match) => ({ ...match.space, reason: match.reason })));
      setAiNote(data.note || '');
      if (!data.matches.length) {
        setError('Nothing in the catalog fits that request yet.');
      }
    } catch (err) {
      setSpaces([]);
      setError(getErrorMessage(err, 'The search could not be completed.'));
    } finally {
      setSearching(false);
    }
  }

  function clearAi() {
    setMode('browse');
    setAiQuery('');
    setAiNote('');
    setError('');
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('This browser cannot share your location.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearAi();
        setOrigin({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: 'Near you',
          source: 'geo',
          zoom: 12,
        });
      },
      () => setError('Location permission was denied. Pick a city instead.')
    );
  }

  const cityValue = origin?.source === 'city' ? origin.label : '';

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Rehearsal · Gallery · Theater</p>
          <h1>StageSpot</h1>
          <p className="hero-tagline">The right room, by the hour.</p>
          <p className="lede">
            Discover rehearsal rooms, exhibition spaces, and small theaters. Describe the event,
            or browse the map.
          </p>
        </div>
        <AiSearchBar onSearch={handleAiSearch} loading={searching} />
      </section>

      <section className="catalog">
        <div className="filter-bar">
          <div className="filter-pills" role="tablist" aria-label="Category">
            <button
              type="button"
              className={mode === 'browse' && !category ? 'pill active' : 'pill'}
              onClick={() => {
                clearAi();
                setCategory('');
              }}
            >
              All rooms
            </button>
            {CATEGORIES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={mode === 'browse' && category === item.value ? 'pill active' : 'pill'}
                onClick={() => {
                  clearAi();
                  setCategory(item.value);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="filter-controls">
            <label>
              City
              <select
                value={cityValue}
                onChange={(event) => {
                  const city = CITIES.find((item) => item.label === event.target.value);
                  clearAi();
                  setOrigin(city ? { ...city, source: 'city', zoom: 12 } : null);
                }}
              >
                <option value="">All cities</option>
                {CITIES.map((city) => (
                  <option key={city.label} value={city.label}>
                    {city.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Within
              <select
                value={distance}
                disabled={!origin}
                onChange={(event) => {
                  clearAi();
                  setDistance(event.target.value);
                }}
              >
                <option value="5">5 km</option>
                <option value="10">10 km</option>
                <option value="25">25 km</option>
                <option value="50">50 km</option>
              </select>
            </label>
            <button type="button" className="btn btn-ghost" onClick={useMyLocation}>
              <LocateFixed size={16} aria-hidden />
              Near me
            </button>
          </div>
        </div>

        <div className="catalog-head">
          <h2>{mode === 'ai' ? 'Matched for you' : 'Open rooms'}</h2>
          <p>
            {loading || searching
              ? 'Looking…'
              : `${spaces.length} ${spaces.length === 1 ? 'space' : 'spaces'}`}
            {origin && mode === 'browse' ? ` · ${origin.label}` : ''}
          </p>
        </div>

        {mode === 'ai' && aiQuery ? (
          <div className="ai-banner">
            <p>
              Results for “{aiQuery}”.
              {aiNote ? ` ${aiNote}` : ''}
            </p>
            <button type="button" className="btn btn-ghost" onClick={clearAi}>
              Show the full catalog
            </button>
          </div>
        ) : null}

        {error ? <p className="alert">{error}</p> : null}

        <div className="catalog-layout">
          <div className="card-grid">
            {!loading && !searching && spaces.length === 0 && !error ? (
              <p className="empty">No rooms match these filters. Try another city or category.</p>
            ) : null}
            {spaces.map((space) => (
              <SpaceCard key={space._id} space={space} />
            ))}
          </div>
          <aside className="map-panel">
            <MapView spaces={spaces} focus={mode === 'browse' ? origin : null} />
          </aside>
        </div>
      </section>
    </>
  );
}
