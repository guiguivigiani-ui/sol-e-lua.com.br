import React, { useEffect, useState } from 'react';
import { ImageOff, Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency, isValidCEP, maskCEP } from '../utils/format';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export function CartDrawer({ open, onClose, onCheckout }: CartDrawerProps) {
  const {
    cart,
    settings,
    cep,
    setCep,
    cartCount,
    cartSubtotal,
    cartDiscount,
    activeCoupon,
    cartShipping,
    cartTotal,
    amountForFreeShipping,
    applyCoupon,
    removeCoupon,
    updateCartQty,
    removeFromCart,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [cepMsg, setCepMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
  };

  const handleCheckCep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidCEP(cep)) {
      setCepMsg('Informe um CEP válido com 8 dígitos.');
      return;
    }
    if (settings.freeShippingThreshold > 0 && amountForFreeShipping === 0) {
      setCepMsg('CEP validado: frete grátis aplicado para este pedido.');
    } else {
      setCepMsg(`CEP validado: frete fixo de ${formatCurrency(settings.fixedShipping)}.`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Sacola de compras"
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l animate-slide-in-right"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)',
          color: 'var(--fg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex h-16 shrink-0 items-center justify-between border-b px-6"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-lg font-semibold">Sacola</h2>
            <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
              ({cartCount} {cartCount === 1 ? 'item' : 'itens'})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border cursor-pointer focus-ring"
            style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
            aria-label="Fechar sacola"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {cart.length > 0 && settings.freeShippingThreshold > 0 && (
          <div
            className="border-b px-6 py-3 text-xs"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            {amountForFreeShipping > 0 ? (
              <p style={{ color: 'var(--muted)' }}>
                Faltam{' '}
                <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--fg)' }}>
                  {formatCurrency(amountForFreeShipping)}
                </span>{' '}
                para frete grátis.
              </p>
            ) : (
              <p className="font-medium" style={{ color: 'var(--fg)' }}>
                Frete grátis liberado para este pedido.
              </p>
            )}
            <div className="mt-2 h-1 w-full overflow-hidden" style={{ backgroundColor: 'var(--border)' }}>
              <div
                className="h-full transition-all duration-300"
                style={{
                  backgroundColor: 'var(--accent)',
                  width: `${Math.min(
                    100,
                    ((settings.freeShippingThreshold - amountForFreeShipping) /
                      settings.freeShippingThreshold) *
                      100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-lg font-medium">Sua sacola está vazia.</p>
              <p className="mt-2 max-w-xs text-sm" style={{ color: 'var(--muted)' }}>
                Escolha uma peça na vitrine para calcular frete e finalizar pelo WhatsApp.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 h-10 border px-5 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-ring"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--fg)',
                }}
              >
                Continuar explorando
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex gap-4 border-b pb-5 last:border-b-0"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div
                    className="h-24 w-20 shrink-0 overflow-hidden border"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ImageOff className="h-4 w-4 opacity-40" />
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-display text-sm font-medium">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        className="shrink-0 p-1 opacity-60 hover:opacity-100 cursor-pointer"
                        style={{ color: 'var(--fg)' }}
                        aria-label={`Remover ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-xs" style={{ color: 'var(--muted)' }}>
                      <span className="font-mono">Tam. {item.size}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.colorName}</span>
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div
                        className="flex h-8 items-center border"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, -1)}
                          className="flex h-full w-8 items-center justify-center cursor-pointer"
                          aria-label="Diminuir quantidade"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, 1)}
                          className="flex h-full w-8 items-center justify-center cursor-pointer"
                          aria-label="Aumentar quantidade"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="text-right font-mono tabular-nums">
                        <p className="text-sm font-semibold">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* CEP Shipping */}
              <div className="border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                  Frete por CEP
                </label>
                <form onSubmit={handleCheckCep} className="mt-2 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cep}
                    onChange={(e) => {
                      setCep(maskCEP(e.target.value));
                      setCepMsg(null);
                    }}
                    placeholder="00000-000"
                    aria-label="CEP para cálculo de frete"
                    className="h-10 flex-1 border px-3 font-mono text-sm outline-none focus-ring"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                  <button
                    type="submit"
                    className="h-10 border px-4 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-ring"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--fg)',
                    }}
                  >
                    Calcular
                  </button>
                </form>
                {cepMsg && (
                  <p className="mt-1.5 text-xs" style={{ color: 'var(--muted)' }}>
                    {cepMsg}
                  </p>
                )}
              </div>

              {/* Coupon */}
              <div className="border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                  Cupom de desconto
                </label>
                {activeCoupon ? (
                  <div
                    className="mt-2 flex items-center justify-between border px-3 py-2.5 text-xs"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
                  >
                    <span className="font-mono font-semibold">
                      {activeCoupon.code} (-{activeCoupon.percent}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCouponMsg(null);
                      }}
                      className="underline cursor-pointer"
                      style={{ color: 'var(--muted)' }}
                    >
                      Remover
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponMsg(null);
                      }}
                      placeholder="Ex: BEMVINDO"
                      aria-label="Código do cupom"
                      className="h-10 flex-1 border px-3 font-mono text-sm uppercase outline-none focus-ring"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                    <button
                      type="submit"
                      className="h-10 border px-4 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-ring"
                      style={{
                        borderColor: 'var(--border-strong)',
                        color: 'var(--fg)',
                      }}
                    >
                      Aplicar
                    </button>
                  </form>
                )}
                {couponMsg && (
                  <p className="mt-1.5 text-xs" style={{ color: couponMsg.ok ? 'var(--fg)' : 'var(--muted)' }}>
                    {couponMsg.text}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer totals */}
        {cart.length > 0 && (
          <div
            className="shrink-0 border-t px-6 py-5"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span style={{ color: 'var(--muted)' }}>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(cartSubtotal)}</span>
              </div>
              {cartDiscount > 0 && activeCoupon && (
                <div className="flex justify-between">
                  <span style={{ color: 'var(--muted)' }}>
                    Desconto ({activeCoupon.code})
                  </span>
                  <span className="font-mono tabular-nums">-{formatCurrency(cartDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span style={{ color: 'var(--muted)' }}>Frete</span>
                <span className="font-mono tabular-nums">
                  {cartShipping === null
                    ? 'Informe o CEP'
                    : cartShipping === 0
                    ? 'Grátis'
                    : formatCurrency(cartShipping)}
                </span>
              </div>
              <div
                className="flex items-baseline justify-between border-t pt-3 text-base font-semibold"
                style={{ borderColor: 'var(--border)' }}
              >
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(cartTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 flex h-12 w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90 cursor-pointer focus-ring"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              Finalizar pedido
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
