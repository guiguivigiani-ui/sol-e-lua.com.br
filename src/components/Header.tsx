import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export type QuickNavKey = 'vitrine' | 'novidades' | 'promocoes' | 'favoritos';

interface HeaderProps {
  activeNav: QuickNavKey;
  onSelectNav: (nav: QuickNavKey) => void;
  onOpenCart: () => void;
}

export function Header({ activeNav, onSelectNav, onOpenCart }: HeaderProps) {
  const { settings, cartCount, favorites } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { key: QuickNavKey; label: string }[] = [
    { key: 'vitrine', label: 'Vitrine' },
    { key: 'novidades', label: 'Novidades' },
    { key: 'promocoes', label: 'Promoções' },
    {
      key: 'favoritos',
      label: favorites.length > 0 ? `Favoritos (${favorites.length})` : 'Favoritos',
    },
  ];

  const handleNavClick = (key: QuickNavKey) => {
    onSelectNav(key);
    setMobileMenuOpen(false);
    const el = document.getElementById('vitrine');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg) 88%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-8 lg:px-12">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#topo"
          onClick={(e) => {
            e.preventDefault();
            onSelectNav('vitrine');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-base font-bold tracking-[0.18em] uppercase whitespace-nowrap shrink-0 focus-ring"
          style={{ color: 'var(--fg)' }}
        >
          {settings.storeName}
        </a>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navegação principal">
          {navItems.map((item) => {
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className="relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-ring"
                style={{ color: active ? 'var(--fg)' : 'var(--muted)' }}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-0.5 h-px"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-10 items-center gap-2.5 border px-4 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 cursor-pointer focus-ring"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
              borderColor: 'var(--accent)',
            }}
            aria-label={`Abrir sacola com ${cartCount} itens`}
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Sacola</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center border md:hidden cursor-pointer focus-ring"
            style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div
          className="border-t px-4 py-4 md:hidden animate-fade-in"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <nav className="flex flex-col gap-1" aria-label="Menu mobile">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className="flex h-11 items-center justify-between border-b text-sm font-medium text-left cursor-pointer"
                style={{
                  borderColor: 'var(--border)',
                  color: activeNav === item.key ? 'var(--fg)' : 'var(--muted)',
                }}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
