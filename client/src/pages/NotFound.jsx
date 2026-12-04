import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="page narrow">
      <p className="eyebrow">404</p>
      <h1>That page is not on the bill.</h1>
      <Link to="/" className="btn btn-primary">Back to StageSpot</Link>
    </section>
  );
}
