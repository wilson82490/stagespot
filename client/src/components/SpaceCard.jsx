import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { categoryLabel } from '../utils/categories.js';
import { cityFromAddress, formatPrice } from '../utils/format.js';

export default function SpaceCard({ space }) {
  const cover = space.images?.[0];

  return (
    <article className={`space-card cat-${space.category}`}>
      <Link to={`/spaces/${space._id}`} className="space-card-media">
        {cover ? <img src={cover} alt="" /> : <span className="media-fallback">StageSpot</span>}
        <span className="category-pill">{categoryLabel(space.category)}</span>
      </Link>
      <div className="space-card-body">
        <div className="space-card-top">
          <h3>
            <Link to={`/spaces/${space._id}`}>{space.title}</Link>
          </h3>
          <p className="price">
            {formatPrice(space.pricePerHour)}
            <span> / hour</span>
          </p>
        </div>
        <p className="city-line">
          <MapPin size={14} aria-hidden />
          {cityFromAddress(space.address)}
        </p>
        {space.reason ? <p className="match-reason">{space.reason}</p> : null}
        {space.equipment?.length ? (
          <ul className="chip-list">
            {space.equipment.slice(0, 3).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
