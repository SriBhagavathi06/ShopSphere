import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useShop } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';

export default function Wishlist() {
  const { wishlist } = useShop();
  const [items, setItems] = useState(null);

  // Re-fetch whenever the id list changes (e.g. an item is removed from a card)
  useEffect(() => {
    api('/wishlist').then((d) => setItems(d.items)).catch(() => setItems([]));
  }, [wishlist]);

  if (!items) return <p className="muted">Loading…</p>;
  if (!items.length)
    return (
      <div className="center">
        <h2>Your wishlist is empty</h2>
        <Link className="btn" to="/">Browse products</Link>
      </div>
    );
  return (
    <>
      <h1>Wishlist</h1>
      <div className="grid">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
    </>
  );
}
