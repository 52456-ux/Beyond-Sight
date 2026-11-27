import { useCallback, useEffect, useState } from 'react';

export default function RandomBook() {
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [coverFailed, setCoverFailed] = useState(false);

  const loadRandomBook = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/books/random');
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not load a book.');
      setBook(data);
      setCoverFailed(false);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRandomBook();
  }, [loadRandomBook]);

  return (
    <section className="random-book-section" id="eye-medicine-books">
      <div className="random-book-heading">
        <div>
          <p className="eyebrow">OPEN LIBRARY PICK</p>
          <h2 className="section-title">Random Eye Medicine Book</h2>
          <p className="section-description">
            Discover a book about ophthalmology, eye health and vision care.
          </p>
        </div>
        <button className="btn btn-primary" type="button" onClick={loadRandomBook} disabled={loading}>
          {loading ? 'Finding a book…' : 'Show another book'}
        </button>
      </div>

      {loading ? (
        <p className="loading-message" role="status">Loading a random book from Open Library…</p>
      ) : error ? (
        <div>
          <p className="api-message error" role="alert">{error}</p>
          <button className="btn btn-outline" type="button" onClick={loadRandomBook}>Try again</button>
        </div>
      ) : book && (
        <article className="random-book-card" aria-live="polite">
          <div className="random-book-cover-wrap">
            {book.coverUrl && !coverFailed ? (           
              <img
                src={book.coverUrl
                ? book.coverUrl.replace("-L.jpg", "-M.jpg?default=false")
                : "/images/cover-placeholder.png"
                }
                alt={`Cover of ${book.title}`}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = "/images/cover-placeholder.png";
                }}/>
            ) : (
              <div className="random-book-no-cover">Cover not available</div>
            )}
          </div>
          <div className="random-book-details">
            <p className="eyebrow">FEATURED BOOK</p>
            <h3>{book.title}</h3>
            <dl className="random-book-meta">
              <div>
                <dt>Author(s)</dt>
                <dd>{book.authors.join(', ')}</dd>
              </div>
              <div>
                <dt>First published</dt>
                <dd>{book.year}</dd>
              </div>
            </dl>
            <a className="btn btn-primary random-book-link" href={book.openLibraryUrl} target="_blank" rel="noreferrer">
              View book on Open Library
            </a>
            <p className="random-book-source">Book information and cover provided by Open Library.</p>
          </div>
        </article>
      )}
    </section>
  );
}
