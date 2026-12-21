import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, PaymentMethod } from '../types/store';
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
  formatCurrency,
  getPaymentLabel,
  isValidCEP,
  maskCEP,
  maskPhone,
} from '../utils/format';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
}

const PAYMENT_OPTIONS: { key: PaymentMethod; title: string; subtitle: string }[] = [
  {
    key: 'pix',
    title: 'PIX',
    subtitle: 'Chave exibida na tela. Envie o comprovante pelo WhatsApp.',
  },
  {
    key: 'credito',
    title: 'Cartão de crédito',
    subtitle: 'Link de pagamento combinado pelo WhatsApp.',
  },
  {
    key: 'debito',
    title: 'Cartão de débito',
    subtitle: 'Link de pagamento combinado pelo WhatsApp.',
  },
  {
    key: 'boleto',
    title: 'Boleto bancário',
    subtitle: 'Boleto gerado e enviado pelo WhatsApp.',
  },
];

export function CheckoutModal({ open, onClose }: CheckoutModalProps) {
  const {
    cart,
    settings,
    cep,
    setCep,
    cartSubtotal,
    cartDiscount,
    activeCoupon,
    cartTotal,
    placeOrder,
    showToast,
  } = useStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [cityState, setCityState] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCopiedPix(false);
    setCopiedMsg(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  const subtotalAfterDiscount = Math.max(0, cartSubtotal - cartDiscount);
  const computedShipping =
    settings.freeShippingThreshold > 0 && subtotalAfterDiscount >= settings.freeShippingThreshold
      ? 0
      : Math.max(0, settings.fixedShipping);
  const displayTotal = Math.max(0, subtotalAfterDiscount + computedShipping);

  const handleClose = () => {
    setCompletedOrder(null);
    setError(null);
    onClose();
  };

  const handleCopy = async (text: string, type: 'pix' | 'msg') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'pix') {
        setCopiedPix(true);
        showToast('Chave PIX copiada.');
        setTimeout(() => setCopiedPix(false), 2000);
      } else {
        setCopiedMsg(true);
        showToast('Mensagem do pedido copiada.');
        setTimeout(() => setCopiedMsg(false), 2000);
      }
    } catch {
      showToast('Selecione e copie manualmente o texto.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) return setError('Informe seu nome completo.');
    if (phone.replace(/\D/g, '').length < 10) return setError('Informe um WhatsApp válido com DDD.');
    if (!isValidCEP(cep)) return setError('Informe um CEP válido com 8 dígitos.');
    if (!street.trim() || !number.trim() || !neighborhood.trim() || !cityState.trim()) {
      return setError('Preencha todos os campos obrigatórios de endereço.');
    }

    const res = await placeOrder({
      customer: { name, phone, email },
      address: {
        cep,
        street: street.trim(),
        number: number.trim(),
        complement: complement.trim(),
        neighborhood: neighborhood.trim(),
        cityState: cityState.trim(),
      },
      paymentMethod,
      notes,
    });

    if (!res.ok || !res.order) {
      setError(res.message || 'Não foi possível concluir o pedido.');
      return;
    }

    setCompletedOrder(res.order);
  };

  const whatsappMessage = completedOrder
    ? buildOrderWhatsAppMessage(completedOrder, settings)
    : '';
  const whatsappUrl = completedOrder
    ? buildWhatsAppUrl(settings.whatsapp, whatsappMessage)
    : '#';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-0 backdrop-blur-sm sm:p-6 animate-fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Finalizar pedido"
    >
      <div
        className="relative flex h-full w-full max-w-4xl flex-col overflow-hidden border sm:h-auto sm:max-h-[92vh]"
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
          <h2 className="font-display text-lg font-semibold">
            {completedOrder ? `Pedido #${completedOrder.number} registrado` : 'Checkout'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center border cursor-pointer focus-ring"
            style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
            aria-label="Fechar checkout"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          {completedOrder ? (
            <div className="mx-auto max-w-2xl space-y-6">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
                  Estoque atualizado automaticamente
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold">
                  Envie o pedido no WhatsApp da loja para concluir.
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                  Seu pedido #{completedOrder.number} foi salvo neste navegador e as quantidades já
                  foram baixadas do estoque local. Clique abaixo para abrir o WhatsApp com todos os
                  dados prontos.
                </p>
              </div>

              {completedOrder.paymentMethod === 'pix' && (
                <div
                  className="border p-5"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
                >
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    Dados para pagamento via PIX (manual)
                  </p>
                  <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-mono text-sm font-semibold select-all">
                        {settings.pixKey || 'Chave não configurada'}
                      </p>
                      {settings.pixHolder && (
                        <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                          Titular: {settings.pixHolder} · Valor:{' '}
                          <span className="font-mono tabular-nums">
                            {formatCurrency(completedOrder.total)}
                          </span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(settings.pixKey, 'pix')}
                      className="inline-flex h-9 items-center justify-center gap-2 border px-4 text-xs font-semibold uppercase tracking-wider whitespace-nowrap cursor-pointer focus-ring"
                      style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                    >
                      {copiedPix ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedPix ? 'Copiada' : 'Copiar chave'}</span>
                    </button>
                  </div>
                </div>
              )}

              {completedOrder.paymentMethod !== 'pix' && (
                <div
                  className="border p-5 text-sm"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <p className="font-medium">
                    Forma escolhida: {getPaymentLabel(completedOrder.paymentMethod)}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                    Envie a mensagem no WhatsApp para receber o link de pagamento seguro
                    (Mercado Pago, Pagar.me ou similar) e confirmar seu pedido.
                  </p>
                </div>
              )}

              {/* Message Preview */}
              <div className="border" style={{ borderColor: 'var(--border)' }}>
                <div
                  className="flex items-center justify-between border-b px-4 py-2.5 text-xs"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    Prévia da mensagem para WhatsApp
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(whatsappMessage, 'msg')}
                    className="inline-flex items-center gap-1.5 font-medium underline cursor-pointer"
                    style={{ color: 'var(--fg)' }}
                  >
                    {copiedMsg ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedMsg ? 'Copiado' : 'Copiar texto'}</span>
                  </button>
                </div>
                <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed" style={{ color: 'var(--fg)' }}>
                  {whatsappMessage}
                </pre>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90 focus-ring"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                >
                  <span>Enviar pedido no WhatsApp</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="h-12 border px-6 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-ring"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                >
                  Voltar à loja
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-5">
              {/* Left form fields */}
              <div className="space-y-6 lg:col-span-3">
                {/* Customer data */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    1. Seus dados
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Nome completo *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        WhatsApp com DDD *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(maskPhone(e.target.value))}
                        placeholder="(11) 99999-9999"
                        className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        E-mail (opcional)
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div className="border-t pt-6" style={{ borderColor: 'var(--border)' }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    2. Endereço de entrega
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-6">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        CEP *
                      </label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        value={cep}
                        onChange={(e) => setCep(maskCEP(e.target.value))}
                        placeholder="00000-000"
                        className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Rua / Avenida *
                      </label>
                      <input
                        type="text"
                        required
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Número *
                      </label>
                      <input
                        type="text"
                        required
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Complemento
                      </label>
                      <input
                        type="text"
                        value={complement}
                        onChange={(e) => setComplement(e.target.value)}
                        placeholder="Apto, bloco..."
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Bairro *
                      </label>
                      <input
                        type="text"
                        required
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Cidade / UF *
                      </label>
                      <input
                        type="text"
                        required
                        value={cityState}
                        onChange={(e) => setCityState(e.target.value)}
                        placeholder="São Paulo / SP"
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Payment */}
                <div className="border-t pt-6" style={{ borderColor: 'var(--border)' }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    3. Forma de pagamento
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PAYMENT_OPTIONS.map((opt) => {
                      const active = paymentMethod === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setPaymentMethod(opt.key)}
                          className="border p-3.5 text-left transition-colors cursor-pointer focus-ring"
                          style={{
                            borderColor: active ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: active ? 'var(--surface-elevated)' : 'var(--surface)',
                          }}
                        >
                          <p className="text-sm font-semibold">{opt.title}</p>
                          <p className="mt-1 text-xs leading-snug" style={{ color: 'var(--muted)' }}>
                            {opt.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {paymentMethod === 'pix' && (
                    <div
                      className="mt-3 border p-3 text-xs"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      Chave PIX da loja:{' '}
                      <span className="font-mono font-semibold">{settings.pixKey}</span>
                      <span className="block mt-1" style={{ color: 'var(--muted)' }}>
                        A confirmação e o envio do comprovante são feitos pelo WhatsApp ao finalizar.
                      </span>
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div>
                  <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                    Observações (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Horário preferencial, referência de entrega..."
                    className="w-full border p-3 text-sm outline-none focus-ring"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                  />
                </div>
              </div>

              {/* Right summary */}
              <div className="lg:col-span-2">
                <div
                  className="sticky top-0 border p-5"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    Resumo do pedido
                  </h3>

                  <div className="mt-4 space-y-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
                    {cart.map((item) => (
                      <div key={item.key} className="flex items-start justify-between gap-3 text-xs">
                        <div>
                          <p className="font-medium">
                            {item.quantity}x {item.name}
                          </p>
                          <p style={{ color: 'var(--muted)' }}>
                            {item.size} · {item.colorName}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--muted)' }}>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatCurrency(cartSubtotal)}</span>
                    </div>
                    {cartDiscount > 0 && activeCoupon && (
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--muted)' }}>
                          Cupom ({activeCoupon.code})
                        </span>
                        <span className="font-mono tabular-nums">-{formatCurrency(cartDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--muted)' }}>Frete</span>
                      <span className="font-mono tabular-nums">
                        {computedShipping === 0 ? 'Grátis' : formatCurrency(computedShipping)}
                      </span>
                    </div>
                    <div
                      className="flex items-baseline justify-between border-t pt-3 text-sm font-semibold"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <span>Total</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(displayTotal || cartTotal)}
                      </span>
                    </div>
                  </div>

                  {error && (
                    <p
                      className="mt-4 border p-2.5 text-xs"
                      style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                      role="alert"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="mt-5 flex h-12 w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90 cursor-pointer focus-ring"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    Confirmar e gerar WhatsApp
                  </button>

                  <p className="mt-3 text-[11px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                    Ao confirmar, o estoque baixa automaticamente neste navegador e a mensagem do
                    pedido fica pronta para envio no WhatsApp da loja.
                  </p>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
