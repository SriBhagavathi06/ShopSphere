import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import ProductDetail from './pages/ProductDetail';
import { Login, Register } from './pages/AuthPages';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Orders from './pages/Orders';
import ProductForm from './pages/ProductForm';
import MyProducts from './pages/MyProducts';
import SellerOrders from './pages/SellerOrders';
import { AdminDashboard, AdminUsers } from './pages/AdminPages';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/cart" element={<ProtectedRoute roles={['user']}><Cart /></ProtectedRoute>} />
          <Route path="/wishlist" element={<ProtectedRoute roles={['user']}><Wishlist /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute roles={['user']}><Orders /></ProtectedRoute>} />

          <Route path="/products/new" element={<ProtectedRoute roles={['admin', 'sales']}><ProductForm /></ProtectedRoute>} />
          <Route path="/products/:id/edit" element={<ProtectedRoute roles={['admin', 'sales']}><ProductForm /></ProtectedRoute>} />
          <Route path="/my-products" element={<ProtectedRoute roles={['admin', 'sales']}><MyProducts /></ProtectedRoute>} />
          <Route path="/seller/orders" element={<ProtectedRoute roles={['sales']}><SellerOrders /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />

          <Route path="*" element={<div className="center"><h2>Page not found</h2><Link to="/">Back to shop</Link></div>} />
        </Routes>
      </main>
    </>
  );
}
