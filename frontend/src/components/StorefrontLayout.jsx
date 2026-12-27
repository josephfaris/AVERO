import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useScrollLock } from '../lib/useScrollLock';
import CartDrawer from './CartDrawer';
import Footer from './Footer';
import Navbar from './Navbar';

export default function StorefrontLayout() {
  const { isCartOpen, closeCart } = useCart();
  const location = useLocation();
  const closeCartRef = useRef(closeCart);

  useScrollLock(isCartOpen);

  useEffect(() => {
    closeCartRef.current = closeCart;
  }, [closeCart]);

  // Leaving the page (a link or the browser's back button) closes the cart drawer
  useEffect(() => {
    closeCartRef.current();
  }, [location.key]);

  useEffect(() => {
    if (!isCartOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeCartRef.current();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-cream text-espresso">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
