import { Outlet } from 'react-router-dom';
import CartDrawer from './CartDrawer';
import Footer from './Footer';
import Navbar from './Navbar';

export default function StorefrontLayout() {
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
