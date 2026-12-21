import React, { useState } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { HERO_LOGO } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/format';

interface HeroProps {
  onExplore: () => void;
}

export function Hero({ onExplore }: HeroProps) {
  const { settings, products } = useStore();
  const [logoError, setLogoError] = useState(false);

  const primaryCoupon = settings.coupons[0];

  return (
    <section id="topo" className="w-full border-b" style={{ borderColor: 'var(--border)' }}>
      {/* Sophisticated gray-to-white gradient backdrop with pure black Sol e Lua logo */}
      <div
        className="relative flex min-h-[440px] w-full flex-col items-center justify-center overflow-hidden px-4 py-16 sm:min-h-[540px] sm:px-8 sm:py-20 lg:px-12"
        style={{
          background:
            'linear-gradient(180deg, #b8b8bc 0%, #d4d4d8 36%, #ededef 72%, #ffffff 100%)',
        }}
      >
        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
          <p className="mb-5 font-mono text-[11px] font-medium tracking-[0.28em] uppercase text-[#27272a]">
            Coleção Essencial
          </p>

          {!logoError ? (
            <div className="w-full max-w-[340px] sm:max-w-[540px] lg:max-w-[660px]">
              <img
                src={HERO_LOGO}
                alt={settings.storeName}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="mx-auto h-auto w-full select-none object-contain"
              />
            </div>
          ) : (
            <h1 className="font-display text-5xl font-semibold tracking-tight text-[#0a0a0a] sm:text-7xl">
              {settings.storeName}
            </h1>
          )}

          <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#27272a] sm:text-base">
            {settings.storeTagline}
          </p>

          <div className="mt-8 flex items-center justify-center">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex h-11 items-center gap-2 bg-[#0a0a0a] px-7 text-xs font-semibold tracking-[0.14em] uppercase text-white transition-opacity hover:opacity-85 cursor-pointer focus-ring"
            >
              <span>Explorar vitrine</span>
              <ArrowDownRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>

      {/* Quiet full-width horizontal specifications strip */}
      <div
        className="mx-auto grid max-w-[1440px] grid-cols-2 border-t sm:grid-cols-4"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'var(--surface)',
        }}
      >
        <div
          className="border-b border-r px-4 py-4 sm:border-b-0 sm:px-8 lg:px-12"
          style={{ borderColor: 'var(--border)' }}
        >
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Catálogo ativo
          </p>
          <p
            className="mt-1 font-mono text-sm font-medium tabular-nums"
            style={{ color: 'var(--fg)' }}
          >
            {products.length} {products.length === 1 ? 'peça' : 'peças'}
          </p>
        </div>

        <div
          className="border-b px-4 py-4 sm:border-b-0 sm:border-r sm:px-8 lg:px-12"
          style={{ borderColor: 'var(--border)' }}
        >
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Frete fixo
          </p>
          <p
            className="mt-1 font-mono text-sm font-medium tabular-nums"
            style={{ color: 'var(--fg)' }}
          >
            {settings.fixedShipping === 0 ? 'Grátis' : formatCurrency(settings.fixedShipping)}
          </p>
        </div>

        <div className="border-r px-4 py-4 sm:px-8 lg:px-12" style={{ borderColor: 'var(--border)' }}>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Frete grátis acima de
          </p>
          <p
            className="mt-1 font-mono text-sm font-medium tabular-nums"
            style={{ color: 'var(--fg)' }}
          >
            {settings.freeShippingThreshold > 0
              ? formatCurrency(settings.freeShippingThreshold)
              : 'Consulte'}
          </p>
        </div>

        <div className="px-4 py-4 sm:px-8 lg:px-12">
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Cupom disponível
          </p>
          <p
            className="mt-1 font-mono text-sm font-medium tabular-nums"
            style={{ color: 'var(--fg)' }}
          >
            {primaryCoupon ? `${primaryCoupon.code} (-${primaryCoupon.percent}%)` : 'Nenhum ativo'}
          </p>
        </div>
      </div>
    </section>
  );
}
