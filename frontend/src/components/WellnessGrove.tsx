import { Link } from 'react-router-dom';

const VIDEOS = [
  { title: 'Welcome to Wellness Grove', text: 'City introduction video will appear here.' },
  { title: 'Neighborhood 1: Population and Samples', text: 'Biostatistics neighborhood video will appear here.' },
  { title: 'Neighborhood 2: Health Data Center', text: 'Health data video will appear here.' },
];

export function WellnessGrove() {
  return (
    <main className="wellness-page">
      <header className="wellness-header">
        <div className="wellness-heading">
          <h1>Wellness Grove</h1>
          <p className="subtitle">A digital city for learning quantitative thinking about health data</p>
        </div>
        <Link to="/" className="text-link">
          ← Back to CNU Tech
        </Link>
      </header>

      <section className="video-gallery">
        {VIDEOS.map((v) => (
          <article className="video-card" key={v.title}>
            <h2>{v.title}</h2>
            <div className="video-placeholder">
              <p>{v.text}</p>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
