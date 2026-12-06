import { AnimatePresence, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OrderPendingPage } from './pages/OrderPendingPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShoppingBagPage } from './pages/ShoppingBagPage';
import { WishlistPage } from './pages/WishlistPage';

function AppRoutes() {
  const { route } = useStore();
  const routeKey = route.page === 'product' ? `product-${route.id}` : route.page;

  const renderPage = () => {
    switch (route.page) {
      case 'product':
        return <ProductDetailPage productId={route.id} />;
      case 'wishlist':
        return <WishlistPage />;
      case 'bag':
        return <ShoppingBagPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'order-pending':
        return <OrderPendingPage />;
      case 'admin':
        return <AdminDashboardPage />;
      case 'login':
        return <LoginPage returnTo={route.returnTo} />;
      case 'account':
        return <AccountPage />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={routeKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        {renderPage()}
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StoreProvider>
          <AppRoutes />
        </StoreProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
