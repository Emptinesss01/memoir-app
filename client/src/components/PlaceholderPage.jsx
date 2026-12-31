import { PageHeader } from './PageHeader.jsx';

export function PlaceholderPage({ eyebrow, title, description }) {
  return (
    <section>
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <div className="placeholder-panel">
        <span className="placeholder-orbit" />
        <h2>This space is being prepared</h2>
        <p>The interface and navigation are ready. This section will be available in a later development stage.</p>
      </div>
    </section>
  );
}
