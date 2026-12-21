import React, { useState } from 'react';
import { Heart, ImageOff } from 'lucide-react';
import { Product } from '../types/store';
import {
  formatCurrency,
  getDiscountPercent,
  getEffectivePrice,
  getTotalStock,
  hasDiscount,
} from '../utils/format';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onOpen: (product: Product) => void;
}

export function ProductCard({ product, isFavorite, onToggleFavorite, onOpen }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  const totalStock = getTotalStock(product);
  const soldOut = totalStock === 0;
  const discounted = hasDiscount(product);
  const discountPct = getDiscountPercent(product);
  const effectivePrice = getEffectivePrice(product);

  // Max 1 quiet tag in top-left (zero badge spam)
  let sealText: string | null = null;
  if (soldOut) {
    sealText = 'Esgotado';
  } else if (discounted) {
    sealText = `-${discountPct}%`;
  } else if (product.isNew) {
    sealText = 'Novo';
  }

  return (
    <article
      className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
      style={{ borderColor: 'var(--border)' }}
    >
      {/* Image Frame */}
      <div
        className="relative aspect-[3/4] w-full overflow-hidden border cursor-pointer"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
        onClick={() => onOpen(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(product);
          }
        }}
        aria-label={`Ver detalhes de ${product.name}`}
      >
        {product.image && !imgError ? (
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03] ${
              soldOut ? 'opacity-45 grayscale' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
            <ImageOff className="h-6 w-6 opacity-40" style={{ color: 'var(--muted)' }} />
            <span className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
              {product.sku}
            </span>
          </div>
        )}

        {/* Single crisp seal */}
        {sealText && (
          <span
            className="absolute left-3 top-3 border px-2 py-1 font-mono text-[11px] font-semibold tracking-wider uppercase"
            style={{
              backgroundColor: soldOut ? '#0a0a0a' : '#ffffff',
              color: soldOut ? '#ffffff' : '#0a0a0a',
              borderColor: soldOut ? '#0a0a0a' : 'rgba(10,10,10,0.16)',
            }}
          >
            {sealText}
          </span>
        )}

        {/* Favorite Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center border bg-white/90 text-[#0a0a0a] backdrop-blur-sm transition-colors hover:bg-white cursor-pointer focus-ring"
          style={{ borderColor: 'rgba(10,10,10,0.15)' }}
          aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
        >
          <Heart
            className="h-4 w-4"
            strokeWidth={1.75}
            fill={isFavorite ? 'currentColor' : 'none'}
          />
        </button>

        {/* Subtle bottom quick hover line */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full border-t border-black/10 bg-white/92 px-4 py-2.5 text-center font-mono text-[11px] font-medium tracking-[0.16em] uppercase text-[#0a0a0a] backdrop-blur-sm transition-transform duration-200 group-hover:translate-y-0">
          {soldOut ? 'Indisponível' : 'Ver peça e tamanhos'}
        </div>
      </div>

      {/* Clean unboxed metadata */}
      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--muted)' }}>
          <span className="uppercase tracking-wider">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{product.sku}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpen(product)}
          className="mt-1 text-left font-display text-base font-medium leading-snug hover:underline cursor-pointer focus-ring"
          style={{ color: 'var(--fg)' }}
        >
          {product.name}
        </button>

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-2.5">
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-[15px] font-semibold" style={{ color: 'var(--fg)' }}>
              {formatCurrency(effectivePrice)}
            </span>
            {discounted && (
              <span className="text-xs line-through" style={{ color: 'var(--muted)' }}>
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <span className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
            {soldOut ? 'Esgotado' : `${totalStock} un.`}
          </span>
        </div>

        {/* Color indicator dots */}
        {product.colors.length > 0 && (
          <div className="mt-2.5 flex items-center gap-1.5">
            {product.colors.map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="h-2.5 w-2.5 border"
                style={{
                  backgroundColor: c.hex,
                  borderColor: 'var(--border-strong)',
                }}
              />
            ))}
            <span className="ml-1 text-[11px]" style={{ color: 'var(--muted)' }}>
              {product.colors.length === 1 ? product.colors[0].name : `${product.colors.length} cores`}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
