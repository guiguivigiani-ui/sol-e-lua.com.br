import React, { useEffect, useState } from 'react';
import { Heart, ImageOff, Minus, Plus, Ruler, X } from 'lucide-react';
import { Product } from '../types/store';
import {
  SIZE_GUIDE_ACCESSORIES,
  SIZE_GUIDE_APPAREL,
  SIZE_GUIDE_TROUSERS,
} from '../data/seed';
import {
  formatCurrency,
  getDiscountPercent,
  getEffectivePrice,
  getSizeStock,
  getTotalStock,
  hasDiscount,
} from '../utils/format';
import { useStore } from '../context/StoreContext';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddedToCart: () => void;
}

export function ProductModal({ product, onClose, onAddedToCart }: ProductModalProps) {
  const { addToCart, isFavorite, toggleFavorite } = useStore();
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showGuide, setShowGuide] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!product) return;
    const firstInStock = product.sizes.find((s) => getSizeStock(product, s) > 0) || product.sizes[0] || '';
    setSelectedSize(firstInStock);
    setSelectedColorIndex(0);
    setQuantity(1);
    setShowGuide(false);
    setFeedback(null);
    setImgError(false);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  const totalStock = getTotalStock(product);
  const soldOut = totalStock === 0;
  const currentSizeStock = selectedSize ? getSizeStock(product, selectedSize) : 0;
  const selectedColor = product.colors[selectedColorIndex] || { name: 'Padrão', hex: '#1a1a1a' };
  const effectivePrice = getEffectivePrice(product);
  const discounted = hasDiscount(product);
  const discountPct = getDiscountPercent(product);
  const fav = isFavorite(product.id);

  const handleSizeSelect = (sz: string) => {
    setSelectedSize(sz);
    setFeedback(null);
    const maxForSize = getSizeStock(product, sz);
    setQuantity(maxForSize > 0 ? Math.min(quantity, maxForSize) : 1);
  };

  const handleAdd = () => {
    if (!selectedSize || currentSizeStock <= 0) {
      setFeedback('Selecione um tamanho disponível.');
      return;
    }
    const res = addToCart(product, selectedSize, selectedColor.name, selectedColor.hex, quantity);
    if (!res.ok) {
      setFeedback(res.message);
      return;
    }
    onClose();
    onAddedToCart();
  };

  const isTrousers = product.category.toLowerCase().includes('calça');
  const isAccessory = product.category.toLowerCase().includes('acessór');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-0 backdrop-blur-sm sm:p-6 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="relative flex h-full w-full max-w-5xl flex-col overflow-y-auto border sm:h-auto sm:max-h-[90vh] lg:grid lg:grid-cols-2 lg:overflow-hidden"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)',
          color: 'var(--fg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="fixed right-4 top-4 z-20 flex h-10 w-10 items-center justify-center border cursor-pointer sm:absolute focus-ring"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--border)',
            color: 'var(--fg)',
          }}
          aria-label="Fechar detalhes da peça"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: Editorial image */}
        <div
          className="relative aspect-[3/4] w-full shrink-0 lg:aspect-auto lg:h-full"
          style={{ backgroundColor: 'var(--surface)' }}
        >
          {product.image && !imgError ? (
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover object-center ${soldOut ? 'opacity-50 grayscale' : ''}`}
            />
          ) : (
            <div className="flex h-full min-h-[300px] w-full flex-col items-center justify-center gap-2">
              <ImageOff className="h-8 w-8 opacity-40" style={{ color: 'var(--muted)' }} />
              <span className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
                {product.sku}
              </span>
            </div>
          )}

          {(soldOut || discounted) && (
            <span
              className="absolute left-4 top-4 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: soldOut ? 'rgba(0,0,0,0.85)' : 'var(--accent)',
                color: soldOut ? '#f5f5f5' : 'var(--accent-fg)',
              }}
            >
              {soldOut ? 'Esgotado' : `-${discountPct}%`}
            </span>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="flex flex-col overflow-y-auto p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{product.sku}</span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-3xl">
            {product.name}
          </h2>

          <div className="mt-4 flex items-baseline gap-3 font-mono tabular-nums">
            <span className="text-2xl font-semibold">{formatCurrency(effectivePrice)}</span>
            {discounted && (
              <span className="text-sm line-through" style={{ color: 'var(--muted)' }}>
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {product.description}
          </p>

          {/* Colors */}
          {product.colors.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                Cor: <span style={{ color: 'var(--fg)' }}>{selectedColor.name}</span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.colors.map((c, idx) => {
                  const active = idx === selectedColorIndex;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColorIndex(idx)}
                      className="inline-flex h-9 items-center gap-2 border px-3 text-xs font-medium cursor-pointer focus-ring"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: active ? 'var(--surface-elevated)' : 'transparent',
                        color: 'var(--fg)',
                      }}
                    >
                      <span
                        className="h-3.5 w-3.5 border"
                        style={{ backgroundColor: c.hex, borderColor: 'var(--border-strong)' }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                Tamanho
              </p>
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs underline cursor-pointer focus-ring"
                style={{ color: 'var(--fg)' }}
              >
                <Ruler className="h-3.5 w-3.5" />
                <span>{showGuide ? 'Ocultar guia de medidas' : 'Guia de medidas'}</span>
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {product.sizes.map((sz) => {
                const stock = getSizeStock(product, sz);
                const disabled = stock <= 0;
                const active = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => handleSizeSelect(sz)}
                    className={`min-w-[52px] h-10 border px-3 font-mono text-xs font-medium transition-colors cursor-pointer focus-ring ${
                      disabled ? 'line-through opacity-45' : ''
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent-fg)' : 'var(--fg)',
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>

            {/* Real stock readout */}
            <p className="mt-2.5 font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
              {selectedSize
                ? currentSizeStock > 1
                  ? `Estoque real: ${currentSizeStock} unidades disponíveis no tamanho ${selectedSize}.`
                  : currentSizeStock === 1
                  ? `Estoque real: última unidade disponível no tamanho ${selectedSize}.`
                  : `Tamanho ${selectedSize} esgotado no momento.`
                : 'Selecione um tamanho.'}
            </p>
          </div>

          {/* Interactive Size Guide */}
          {showGuide && (
            <div
              className="mt-4 border p-4 animate-fade-in"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider">
                Guia de medidas (cm)
              </p>
              <div className="overflow-x-auto">
                {isAccessory ? (
                  <table className="w-full text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                        <th className="py-1.5 pr-3 font-medium">Tam.</th>
                        <th className="py-1.5 pr-3 font-medium">Largura</th>
                        <th className="py-1.5 pr-3 font-medium">Altura</th>
                        <th className="py-1.5 pr-3 font-medium">Prof.</th>
                        <th className="py-1.5 font-medium">Alça</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_GUIDE_ACCESSORIES.map((row) => (
                        <tr key={row.size}>
                          <td className="py-2 pr-3 font-semibold">{row.size}</td>
                          <td className="py-2 pr-3">{row.width}</td>
                          <td className="py-2 pr-3">{row.height}</td>
                          <td className="py-2 pr-3">{row.depth}</td>
                          <td className="py-2">{row.strap}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : isTrousers ? (
                  <table className="w-full text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                        <th className="py-1.5 pr-3 font-medium">Tam.</th>
                        <th className="py-1.5 pr-3 font-medium">Cintura</th>
                        <th className="py-1.5 pr-3 font-medium">Quadril</th>
                        <th className="py-1.5 pr-3 font-medium">Entrepernas</th>
                        <th className="py-1.5 font-medium">Compr.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_GUIDE_TROUSERS.map((row) => (
                        <tr key={row.size} className="border-b last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                          <td className="py-2 pr-3 font-semibold">{row.size}</td>
                          <td className="py-2 pr-3">{row.waist}</td>
                          <td className="py-2 pr-3">{row.hip}</td>
                          <td className="py-2 pr-3">{row.inseam}</td>
                          <td className="py-2">{row.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                        <th className="py-1.5 pr-3 font-medium">Tam.</th>
                        <th className="py-1.5 pr-3 font-medium">Peito</th>
                        <th className="py-1.5 pr-3 font-medium">Cintura</th>
                        <th className="py-1.5 pr-3 font-medium">Quadril</th>
                        <th className="py-1.5 font-medium">Compr.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_GUIDE_APPAREL.map((row) => (
                        <tr key={row.size} className="border-b last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                          <td className="py-2 pr-3 font-semibold">{row.size}</td>
                          <td className="py-2 pr-3">{row.chest}</td>
                          <td className="py-2 pr-3">{row.waist}</td>
                          <td className="py-2 pr-3">{row.hip}</td>
                          <td className="py-2">{row.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Quantity + CTA */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <div
              className="flex h-12 w-32 shrink-0 items-center justify-between border"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || currentSizeStock <= 0}
                className="flex h-full w-10 items-center justify-center disabled:opacity-30 cursor-pointer"
                aria-label="Diminuir quantidade"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-sm font-medium tabular-nums">{currentSizeStock > 0 ? quantity : 0}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentSizeStock), q + 1))}
                disabled={quantity >= currentSizeStock || currentSizeStock <= 0}
                className="flex h-full w-10 items-center justify-center disabled:opacity-30 cursor-pointer"
                aria-label="Aumentar quantidade"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={soldOut || currentSizeStock <= 0}
              className="flex h-12 flex-1 items-center justify-center px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer focus-ring"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              {soldOut
                ? 'Esgotado'
                : currentSizeStock <= 0
                ? 'Tamanho esgotado'
                : 'Adicionar à sacola'}
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              className="flex h-12 w-full items-center justify-center gap-2 border px-4 text-xs font-semibold uppercase tracking-wider sm:w-12 sm:px-0 cursor-pointer focus-ring"
              style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
              aria-label={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            >
              <Heart className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} />
              <span className="sm:hidden">{fav ? 'Salvo' : 'Favoritar'}</span>
            </button>
          </div>

          {feedback && (
            <p className="mt-3 text-xs font-medium" style={{ color: 'var(--fg)' }} role="alert">
              {feedback}
            </p>
          )}

          {/* Composition */}
          {product.composition && (
            <div className="mt-8 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                Composição e construção
              </p>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--fg)' }}>
                {product.composition}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
