import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MapView from '../components/MapView.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { CATEGORIES } from '../utils/categories.js';

const EMPTY = {
  title: '',
  description: '',
  category: 'SALA_PROVA',
  pricePerHour: '',
  address: '',
  latitude: '',
  longitude: '',
  equipment: '',
  imageUrls: '',
};

export default function CreateSpace() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  const preview = useMemo(() => {
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng) || form.latitude === '' || form.longitude === '') {
      return [];
    }
    return [
      {
        title: form.title || 'New space',
        pricePerHour: Number(form.pricePerHour) || undefined,
        location: { type: 'Point', coordinates: [lng, lat] },
      },
    ];
  }, [form.latitude, form.longitude, form.title, form.pricePerHour]);

  const focus = preview.length
    ? { lat: Number(form.latitude), lng: Number(form.longitude), zoom: 14 }
    : null;

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        title: form.title,
        description: form.description,
        category: form.category,
        pricePerHour: form.pricePerHour,
        address: form.address,
        latitude: form.latitude,
        longitude: form.longitude,
        equipment: form.equipment,
        imageUrls: form.imageUrls,
      };

      let response;
      if (files.length) {
        const data = new FormData();
        Object.entries(payload).forEach(([key, value]) => data.append(key, value));
        files.forEach((file) => data.append('images', file));
        response = await api.post('/spaces', data);
      } else {
        response = await api.post('/spaces', payload);
      }

      navigate(`/spaces/${response.data._id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'The space could not be published.'));
      setSubmitting(false);
    }
  }

  return (
    <section className="page">
      <p className="eyebrow">Host</p>
      <h1>List a space</h1>
      <p className="lede">
        Publish a rehearsal room, gallery, or theater. Click the map to set the pin, or type the coordinates.
      </p>

      <form className="create-layout" onSubmit={handleSubmit}>
        <div className="stack-form">
          <label>
            Title
            <input name="title" value={form.title} onChange={update} required maxLength={120} />
          </label>
          <label>
            Description
            <textarea name="description" value={form.description} onChange={update} required rows={5} maxLength={2000} />
          </label>
          <div className="split-fields">
            <label>
              Category
              <select name="category" value={form.category} onChange={update}>
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Price per hour (EUR)
              <input name="pricePerHour" type="number" min="1" step="0.5" value={form.pricePerHour} onChange={update} required />
            </label>
          </div>
          <label>
            Address
            <input name="address" value={form.address} onChange={update} required placeholder="Via Roma 10, Milan" />
          </label>
          <label>
            Equipment
            <input name="equipment" value={form.equipment} onChange={update} placeholder="Drum kit, PA, Piano" />
          </label>
          <label>
            Image URLs, one per line
            <textarea
              name="imageUrls"
              value={form.imageUrls}
              onChange={update}
              rows={3}
              placeholder="https://images.unsplash.com/..."
            />
          </label>
          <label>
            Or upload images
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, 5))}
            />
          </label>
          <p className="fine-print">
            Uploads need Cloudinary keys in the API. URL-only listings work without them. At least one image is required.
          </p>
          {error ? <p className="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Publishing…' : 'Publish space'}
          </button>
        </div>

        <div className="create-map">
          <MapView
            spaces={preview}
            focus={focus}
            onPick={(lat, lng) => {
              setForm((current) => ({
                ...current,
                latitude: lat.toFixed(5),
                longitude: lng.toFixed(5),
              }));
            }}
          />
          <div className="split-fields">
            <label>
              Latitude
              <input name="latitude" value={form.latitude} onChange={update} required inputMode="decimal" />
            </label>
            <label>
              Longitude
              <input name="longitude" value={form.longitude} onChange={update} required inputMode="decimal" />
            </label>
          </div>
          <p className="fine-print">Click the map to drop the pin. Longitude is stored first, which is what GeoJSON expects.</p>
        </div>
      </form>
    </section>
  );
}
