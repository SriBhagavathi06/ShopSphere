import { useEffect, useState } from 'react';
import { api } from '../api';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ q: '', category: '', minPrice: '', maxPrice: '', sort: 'newest' });
  const [debounced, setDebounced] = useState(filters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/products/categories').then(setCategories).catch(() => {});
  }, []);

  // debounce typing so we don't hit the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => { setDebounced(filters); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [filters]);

  useEffect(() => {
    const params = new URLSearchParams({ page, limit: 12, sort: debounced.sort });
    ['q', 'category', 'minPrice', 'maxPrice'].forEach((k) => debounced[k] !== '' && params.set(k, debounced[k]));
    setLoading(true);
    api(`/products?${params}`)
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [debounced, page]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const reset = () => setFilters({ q: '', category: '', minPrice: '', maxPrice: '', sort: 'newest' });

  return (
    <>
      <section className="filters">
        <input type="search" placeholder="Search products…" value={filters.q} onChange={set('q')} aria-label="Search" />
        <select value={filters.category} onChange={set('category')} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="number" min="0" placeholder="Min ₹" value={filters.minPrice} onChange={set('minPrice')} aria-label="Minimum price" />
        <input type="number" min="0" placeholder="Max ₹" value={filters.maxPrice} onChange={set('maxPrice')} aria-label="Maximum price" />
        <select value={filters.sort} onChange={set('sort')} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name</option>
        </select>
        <button className="btn ghost" onClick={reset}>Reset</button>
      </section>

      {error && <p className="error">{error}</p>}
      <p className="muted">{loading ? 'Loading…' : `${data.total} product${data.total === 1 ? '' : 's'}`}</p>

      <div className="grid">
        {data.items.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
      {!loading && !data.items.length && !error && <p className="center muted">No products match your filters.</p>}

      {data.pages > 1 && (
        <div className="pager">
          <button className="btn ghost small" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn ghost small" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </>
  );
}
