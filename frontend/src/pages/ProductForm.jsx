import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, PLACEHOLDER } from '../api';
import { useShop } from '../context/ShopContext';

const empty = { name: '', description: '', price: '', category: '', stock: 50 };

export default function ProductForm() {
  const { id } = useParams();
  const editing = !!id;
  const nav = useNavigate();
  const { notify } = useShop();
  const [f, setF] = useState(empty);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api(`/products/${id}`)
      .then((p) => {
        setF({ name: p.name, description: p.description, price: p.price, category: p.category, stock: p.stock });
        setPreview(p.imageUrl);
      })
      .catch((e) => setError(e.message));
  }, [id, editing]);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const form = new FormData();
      Object.entries(f).forEach(([k, v]) => form.append(k, v));
      if (file) form.append('image', file); // goes to the API, which streams it to Cloudinary
      await api(editing ? `/products/${id}` : '/products', { method: editing ? 'PUT' : 'POST', form });
      notify(editing ? 'Product updated' : 'Product created');
      nav('/my-products');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>{editing ? 'Edit product' : 'Add product'}</h2>
      <label>Name<input required value={f.name} onChange={set('name')} /></label>
      <label>Description<textarea rows="3" value={f.description} onChange={set('description')} /></label>
      <div className="two">
        <label>Price (₹)<input type="number" min="0" step="0.01" required value={f.price} onChange={set('price')} /></label>
        <label>Stock<input type="number" min="0" step="1" value={f.stock} onChange={set('stock')} /></label>
      </div>
      <label>Category<input required list="cats" value={f.category} onChange={set('category')} placeholder="e.g. Electronics" /></label>
      <datalist id="cats">{['Electronics', 'Fashion', 'Home', 'Sports', 'Books'].map((c) => <option key={c} value={c} />)}</datalist>
      <label>Image
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files[0] || null)} />
      </label>
      <img className="preview" src={preview || PLACEHOLDER} alt="Preview" onError={(e) => (e.currentTarget.src = PLACEHOLDER)} />
      {error && <p className="error">{error}</p>}
      <button className="btn block" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</button>
    </form>
  );
}
