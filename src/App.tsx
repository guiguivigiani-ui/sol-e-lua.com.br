import React, { useState } from 'react';
import { StoreProvider } from './context/StoreContext';
import { Header, QuickNavKey } from './components/Header';
import { Hero } from './components/Hero';
import { CatalogSection } from './components/CatalogSection';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AdminModal } from './components/AdminModal';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toast } from './components/Toast';
import { Product } from './types/store';

function StorefrontShell() {
  const [activeNav, setActiveNav] = useState<QuickNavKey>('vitrine');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const handleExplore = () => {
    const el = document.getElementById('vitrine');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="flex min-h-screen flex-col transition-colors duration-200"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}
    >
      <Header
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        <Hero onExplore={handleExplore} />
        <CatalogSection
          activeNav={activeNav}
          onChangeNav={setActiveNav}
          onSelectProduct={(product) => setSelectedProduct(product)}
        />
      </main>

      <Footer onSelectNav={setActiveNav} onOpenAdmin={() => setAdminOpen(true)} />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddedToCart={() => setCartOpen(true)}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />

      <AdminModal open={adminOpen} onClose={() => setAdminOpen(false)} />

      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StorefrontShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
