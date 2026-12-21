import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  ImageOff,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AVAILABLE_SIZE_OPTIONS, THEME_PALETTES } from '../data/seed';
import { Order, OrderStatus, Product, ProductColor } from '../types/store';
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
  compressImageFile,
  couponsToText,
  formatCurrency,
  formatDateTime,
  generateId,
  getEffectivePrice,
  getPaymentLabel,
  getTotalStock,
  parseCouponsText,
} from '../utils/format';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
}

type AdminTab = 'pecas' | 'pedidos' | 'config' | 'backup';

const ORDER_STATUSES: { key: OrderStatus; label: string }[] = [
  { key: 'aguardando', label: 'Aguardando' },
  { key: 'pago', label: 'Pago' },
  { key: 'enviado', label: 'Enviado' },
  { key: 'entregue', label: 'Entregue' },
  { key: 'cancelado', label: 'Cancelado' },
];

function createEmptyProduct(): Product {
  return {
    id: generateId('prod'),
    sku: `SL-${Math.floor(100 + Math.random() * 899)}`,
    name: '',
    category: 'Camisetas',
    description: '',
    composition: '',
    price: 0,
    promoPrice: null,
    image: '',
    sizes: ['P', 'M', 'G'],
    colors: [{ name: 'Preto', hex: '#141414' }],
    stockBySize: { P: 3, M: 5, G: 3 },
    soldCount: 0,
    isNew: true,
    createdAt: Date.now(),
  };
}

export function AdminModal({ open, onClose }: AdminModalProps) {
  const {
    products,
    orders,
    settings,
    user,
    isAdmin,
    isOwnerAdmin,
    adminEmails,
    authReady,
    cloudCatalogEmpty,
    signInAdmin,
    signOutAdmin,
    addAdminEmail,
    removeAdminEmail,
    saveProduct,
    deleteProduct,
    updateOrderStatus,
    restoreOrderStock,
    updateSettings,
    exportBackup,
    importBackup,
    resetDemoProducts,
    showToast,
  } = useStore();

  const ADMIN_PIN = '93621';

  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<AdminTab>('config');

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#141414');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Order detail expand
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Settings local draft
  const [draftName, setDraftName] = useState(settings.storeName);
  const [draftTagline, setDraftTagline] = useState(settings.storeTagline);
  const [draftWhatsapp, setDraftWhatsapp] = useState(settings.whatsapp);
  const [draftPixKey, setDraftPixKey] = useState(settings.pixKey);
  const [draftPixHolder, setDraftPixHolder] = useState(settings.pixHolder);
  const [draftFixedShipping, setDraftFixedShipping] = useState(String(settings.fixedShipping));
  const [draftFreeThreshold, setDraftFreeThreshold] = useState(
    String(settings.freeShippingThreshold)
  );
  const [draftCouponsText, setDraftCouponsText] = useState(couponsToText(settings.coupons));
  const [draftThemeId, setDraftThemeId] = useState(settings.themeId);
  const [draftCustomBg, setDraftCustomBg] = useState(settings.customBg || '#ffffff');
  const [draftCustomAccent, setDraftCustomAccent] = useState(settings.customAccent || '#0a0a0a');

  // Backup state
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setPinUnlocked(false);
    setPinInput('');
    setPinError(null);
    setAuthError(null);
    setBackupMessage(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setDraftName(settings.storeName);
    setDraftTagline(settings.storeTagline);
    setDraftWhatsapp(settings.whatsapp);
    setDraftPixKey(settings.pixKey);
    setDraftPixHolder(settings.pixHolder);
    setDraftFixedShipping(String(settings.fixedShipping));
    setDraftFreeThreshold(String(settings.freeShippingThreshold));
    setDraftCouponsText(couponsToText(settings.coupons));
    setDraftThemeId(settings.themeId);
    setDraftCustomBg(settings.customBg || '#ffffff');
    setDraftCustomAccent(settings.customAccent || '#0a0a0a');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, settings, onClose]);

  if (!open) return null;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setPinUnlocked(true);
      setPinError(null);
      setPinInput('');
    } else {
      setPinError('PIN incorreto. Tente novamente.');
      setPinInput('');
    }
  };

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    const res = await signInAdmin();
    if (!res.ok) {
      setAuthError(res.message);
    }
    setSigningIn(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImage(true);
    try {
      // Compress tightly so the image fits comfortably in Firestore (< 350KB)
      let dataUrl = await compressImageFile(file, 640, 0.68);
      if (dataUrl.length > 340000) {
        dataUrl = await compressImageFile(file, 480, 0.58);
      }
      if (dataUrl.length > 340000) {
        showToast('Imagem muito pesada. Escolha uma foto mais leve ou cole uma URL.');
        return;
      }
      setEditingProduct({ ...editingProduct, image: dataUrl });
      showToast('Foto carregada e otimizada para a nuvem.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao processar imagem.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const toggleProductSize = (size: string) => {
    if (!editingProduct) return;
    const exists = editingProduct.sizes.includes(size);
    if (exists) {
      const nextSizes = editingProduct.sizes.filter((s) => s !== size);
      const nextStock = { ...editingProduct.stockBySize };
      delete nextStock[size];
      setEditingProduct({ ...editingProduct, sizes: nextSizes, stockBySize: nextStock });
    } else {
      setEditingProduct({
        ...editingProduct,
        sizes: [...editingProduct.sizes, size],
        stockBySize: { ...editingProduct.stockBySize, [size]: 0 },
      });
    }
  };

  const handleAddColor = () => {
    if (!editingProduct || !newColorName.trim()) return;
    const color: ProductColor = { name: newColorName.trim(), hex: newColorHex };
    setEditingProduct({
      ...editingProduct,
      colors: [...editingProduct.colors, color],
    });
    setNewColorName('');
  };

  const handleSaveProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name.trim()) {
      showToast('Informe o nome da peça.');
      return;
    }
    if (editingProduct.price <= 0) {
      showToast('Informe um preço válido.');
      return;
    }
    if (editingProduct.sizes.length === 0) {
      showToast('Selecione pelo menos um tamanho.');
      return;
    }
    setSaving(true);
    const cleanPromo =
      editingProduct.promoPrice &&
      editingProduct.promoPrice > 0 &&
      editingProduct.promoPrice < editingProduct.price
        ? editingProduct.promoPrice
        : null;
    const res = await saveProduct({
      ...editingProduct,
      name: editingProduct.name.trim(),
      sku: editingProduct.sku.trim() || `SL-${Date.now().toString().slice(-3)}`,
      category: editingProduct.category.trim() || 'Geral',
      promoPrice: cleanPromo,
      colors:
        editingProduct.colors.length > 0
          ? editingProduct.colors
          : [{ name: 'Padrão', hex: '#141414' }],
    });
    setSaving(false);
    if (res.ok) {
      setEditingProduct(null);
    } else {
      showToast(res.message);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateSettings({
      storeName: draftName.trim() || 'NOIR STUDIO',
      storeTagline: draftTagline.trim(),
      whatsapp: draftWhatsapp.replace(/\D/g, ''),
      pixKey: draftPixKey.trim(),
      pixHolder: draftPixHolder.trim(),
      fixedShipping: Math.max(0, parseFloat(draftFixedShipping.replace(',', '.')) || 0),
      freeShippingThreshold: Math.max(0, parseFloat(draftFreeThreshold.replace(',', '.')) || 0),
      coupons: parseCouponsText(draftCouponsText),
      pin: settings.pin,
      themeId: draftThemeId,
      customBg: draftCustomBg,
      customAccent: draftCustomAccent,
    });
    setSaving(false);
    if (!res.ok) showToast(res.message);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importBackup(text);
      setBackupMessage({ ok: res.ok, text: res.message });
    } catch {
      setBackupMessage({ ok: false, text: 'Erro ao ler o arquivo selecionado.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyOrderMsg = async (order: Order) => {
    const msg = buildOrderWhatsAppMessage(order, settings);
    try {
      await navigator.clipboard.writeText(msg);
      showToast(`Mensagem do pedido #${order.number} copiada.`);
    } catch {
      showToast('Não foi possível copiar automaticamente.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-0 backdrop-blur-sm sm:p-6 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Área do lojista"
    >
      <div
        className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden border sm:h-[88vh]"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)',
          color: 'var(--fg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div
          className="flex h-16 shrink-0 items-center justify-between border-b px-6"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-3">
            <Lock className="h-4 w-4" style={{ color: 'var(--muted)' }} />
            <h2 className="font-display text-base font-semibold uppercase tracking-wider">
              Área do lojista
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {pinUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setPinUnlocked(false);
                  setPinInput('');
                  setPinError(null);
                }}
                className="h-8 border px-3 text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              >
                Bloquear
              </button>
            )}
            {pinUnlocked && user && (
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="inline-flex h-8 items-center gap-1.5 border px-3 text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center border cursor-pointer focus-ring"
              style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
              aria-label="Fechar área do lojista"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* PIN Gate (always asked first when entering Área do lojista) */}
        {!pinUnlocked ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <form
              onSubmit={handlePinSubmit}
              className="w-full max-w-sm space-y-5 border p-8 text-center"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div>
                <h3 className="font-display text-xl font-semibold">Digite o PIN</h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                  Informe o PIN de acesso para entrar na Área do lojista.
                </p>
              </div>
              <div>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  maxLength={10}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="•••••"
                  aria-label="PIN da área do lojista"
                  className="h-12 w-full border px-4 text-center font-mono text-lg tracking-[0.4em] outline-none focus-ring"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--border)',
                    color: 'var(--fg)',
                  }}
                />
                {pinError && (
                  <p className="mt-2.5 text-xs font-medium" style={{ color: 'var(--fg)' }} role="alert">
                    {pinError}
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90 cursor-pointer focus-ring"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                Continuar
              </button>
            </form>
          </div>
        ) : !isAdmin ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <div
              className="w-full max-w-md space-y-5 border p-8 text-center"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div>
                <h3 className="font-display text-xl font-semibold">Acesso do proprietário</h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                  Entre com a conta Google autorizada da loja para alterar configurações, peças,
                  estoque e pedidos com salvamento online para todos os visitantes.
                </p>
              </div>

              {!authReady ? (
                <p className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
                  Verificando sessão...
                </p>
              ) : (
                <>
                  {user && !isAdmin && (
                    <p
                      className="border p-3 text-xs"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg)',
                        color: 'var(--fg)',
                      }}
                    >
                      A conta <span className="font-mono">{user.email}</span> não tem permissão de
                      administrador desta loja. Entre com a conta proprietária.
                    </p>
                  )}

                  {authError && (
                    <p
                      className="border p-3 text-xs"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg)',
                        color: 'var(--fg)',
                      }}
                      role="alert"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleGoogleLogin()}
                    disabled={signingIn}
                    className="flex h-12 w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer focus-ring"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    {signingIn ? 'Abrindo login...' : 'Entrar com Google'}
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Cloud sync banner */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-6 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--muted)',
              }}
            >
              <span>
                Conectado como <span className="font-mono" style={{ color: 'var(--fg)' }}>{user?.email}</span> — toda
                alteração salva aqui fica publicada na hora para todos os visitantes.
              </span>
            </div>

            {/* Tabs */}
            <div
              className="flex shrink-0 items-center gap-1 overflow-x-auto border-b px-6"
              style={{ borderColor: 'var(--border)' }}
            >
              {(
                [
                  { key: 'config', label: 'Configurações' },
                  { key: 'pecas', label: `Peças (${products.length})` },
                  { key: 'pedidos', label: `Pedidos (${orders.length})` },
                  { key: 'backup', label: 'Backup' },
                ] as { key: AdminTab; label: string }[]
              ).map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setTab(t.key);
                      setEditingProduct(null);
                    }}
                    className="relative h-12 px-4 text-xs font-semibold uppercase tracking-wider whitespace-nowrap cursor-pointer focus-ring"
                    style={{ color: active ? 'var(--fg)' : 'var(--muted)' }}
                  >
                    {t.label}
                    {active && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-0.5"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* TAB: PEÇAS */}
              {tab === 'pecas' && !editingProduct && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold">Cadastro de peças</h3>
                      <p className="text-xs" style={{ color: 'var(--muted)' }}>
                        Toda alteração salva aqui aparece imediatamente para todos os visitantes.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {cloudCatalogEmpty && (
                        <button
                          type="button"
                          onClick={() => void resetDemoProducts()}
                          className="h-10 border px-4 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                          style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                        >
                          Publicar exemplos na nuvem
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingProduct(createEmptyProduct())}
                        className="inline-flex h-10 items-center gap-2 px-4 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-ring"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        <Plus className="h-4 w-4" />
                        <span>Nova peça</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border" style={{ borderColor: 'var(--border)' }}>
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr
                          className="border-b text-xs uppercase tracking-wider"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--muted)',
                          }}
                        >
                          <th className="p-3 font-medium">Peça</th>
                          <th className="p-3 font-medium">Categoria</th>
                          <th className="p-3 font-medium">Preço</th>
                          <th className="p-3 font-medium">Estoque</th>
                          <th className="p-3 font-medium text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                        {products.map((prod) => {
                          const total = getTotalStock(prod);
                          const eff = getEffectivePrice(prod);
                          return (
                            <tr key={prod.id}>
                              <td className="p-3">
                                <div className="flex items-center gap-3">
                                  <div
                                    className="h-12 w-10 shrink-0 overflow-hidden border"
                                    style={{
                                      backgroundColor: 'var(--surface)',
                                      borderColor: 'var(--border)',
                                    }}
                                  >
                                    {prod.image ? (
                                      <img
                                        src={prod.image}
                                        alt={prod.name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <div className="flex h-full w-full items-center justify-center">
                                        <ImageOff className="h-3.5 w-3.5 opacity-40" />
                                      </div>
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-medium leading-snug">{prod.name}</p>
                                    <p className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                                      {prod.sku} · {prod.soldCount || 0} vendidos
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3 text-xs" style={{ color: 'var(--muted)' }}>
                                {prod.category}
                              </td>
                              <td className="p-3 font-mono text-xs tabular-nums">
                                <div>{formatCurrency(eff)}</div>
                                {prod.promoPrice && prod.promoPrice < prod.price && (
                                  <div className="line-through" style={{ color: 'var(--muted)' }}>
                                    {formatCurrency(prod.price)}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 font-mono text-xs tabular-nums">
                                <span>{total === 0 ? 'Esgotado' : `${total} un.`}</span>
                                <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                                  {prod.sizes.map((s) => `${s}:${prod.stockBySize[s] ?? 0}`).join(' · ')}
                                </div>
                              </td>
                              <td className="p-3">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingProduct({
                                        ...prod,
                                        stockBySize: { ...prod.stockBySize },
                                        colors: [...prod.colors],
                                        sizes: [...prod.sizes],
                                      })
                                    }
                                    className="inline-flex h-8 w-8 items-center justify-center border cursor-pointer"
                                    style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                                    aria-label={`Editar ${prod.name}`}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  {confirmDeleteId === prod.id ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void deleteProduct(prod.id);
                                        setConfirmDeleteId(null);
                                      }}
                                      className="h-8 border px-2.5 text-[11px] font-semibold uppercase cursor-pointer"
                                      style={{
                                        backgroundColor: 'var(--accent)',
                                        color: 'var(--accent-fg)',
                                        borderColor: 'var(--accent)',
                                      }}
                                    >
                                      Confirmar
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(prod.id)}
                                      className="inline-flex h-8 w-8 items-center justify-center border cursor-pointer"
                                      style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
                                      aria-label={`Excluir ${prod.name}`}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Product Editor Form */}
              {tab === 'pecas' && editingProduct && (
                <form onSubmit={(e) => void handleSaveProductSubmit(e)} className="space-y-6">
                  <div
                    className="flex items-center justify-between border-b pb-4"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <h3 className="font-display text-lg font-semibold">
                      {products.some((p) => p.id === editingProduct.id) ? 'Editar peça' : 'Nova peça'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="h-9 border px-4 text-xs uppercase tracking-wider cursor-pointer"
                      style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                    >
                      Cancelar
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Photo Upload */}
                    <div className="space-y-3">
                      <p
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--muted)' }}
                      >
                        Foto da peça
                      </p>
                      <div
                        className="relative aspect-[3/4] w-full overflow-hidden border"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                      >
                        {editingProduct.image ? (
                          <img
                            src={editingProduct.image}
                            alt="Prévia da peça"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-xs"
                            style={{ color: 'var(--muted)' }}
                          >
                            <Upload className="h-6 w-6 opacity-50" />
                            <span>Envie uma foto do celular ou computador</span>
                          </div>
                        )}
                      </div>

                      <label
                        className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 border text-xs font-semibold uppercase tracking-wider"
                        style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploadingImage ? 'Processando...' : 'Escolher foto'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleImageUpload(e)}
                          className="hidden"
                        />
                      </label>

                      <input
                        type="text"
                        value={editingProduct.image.startsWith('data:') ? '' : editingProduct.image}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, image: e.target.value })
                        }
                        placeholder="Ou cole o link da imagem (https://...)"
                        className="h-9 w-full border px-2.5 text-xs outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />

                      {editingProduct.image && (
                        <button
                          type="button"
                          onClick={() => setEditingProduct({ ...editingProduct, image: '' })}
                          className="w-full text-xs underline cursor-pointer"
                          style={{ color: 'var(--muted)' }}
                        >
                          Remover foto
                        </button>
                      )}
                    </div>

                    {/* Details */}
                    <div className="space-y-4 lg:col-span-2">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                            Nome da peça *
                          </label>
                          <input
                            type="text"
                            required
                            value={editingProduct.name}
                            onChange={(e) =>
                              setEditingProduct({ ...editingProduct, name: e.target.value })
                            }
                            className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              color: 'var(--fg)',
                            }}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                            Código / SKU
                          </label>
                          <input
                            type="text"
                            value={editingProduct.sku}
                            onChange={(e) =>
                              setEditingProduct({
                                ...editingProduct,
                                sku: e.target.value.toUpperCase(),
                              })
                            }
                            className="h-10 w-full border px-3 font-mono text-sm uppercase outline-none focus-ring"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              color: 'var(--fg)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                            Categoria
                          </label>
                          <input
                            type="text"
                            value={editingProduct.category}
                            onChange={(e) =>
                              setEditingProduct({ ...editingProduct, category: e.target.value })
                            }
                            className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              color: 'var(--fg)',
                            }}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                            Preço (R$) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={editingProduct.price || ''}
                            onChange={(e) =>
                              setEditingProduct({
                                ...editingProduct,
                                price: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              color: 'var(--fg)',
                            }}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                            Preço promocional (R$)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editingProduct.promoPrice ?? ''}
                            onChange={(e) =>
                              setEditingProduct({
                                ...editingProduct,
                                promoPrice: e.target.value ? parseFloat(e.target.value) : null,
                              })
                            }
                            placeholder="Opcional"
                            className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              color: 'var(--fg)',
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                          Descrição
                        </label>
                        <textarea
                          rows={2}
                          value={editingProduct.description}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, description: e.target.value })
                          }
                          className="w-full border p-3 text-sm outline-none focus-ring"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--fg)',
                          }}
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                          Composição e cuidados
                        </label>
                        <input
                          type="text"
                          value={editingProduct.composition}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, composition: e.target.value })
                          }
                          className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--fg)',
                          }}
                        />
                      </div>

                      {/* Sizes & Stock per Size */}
                      <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                        <p
                          className="mb-2 text-xs font-semibold uppercase tracking-wider"
                          style={{ color: 'var(--muted)' }}
                        >
                          Tamanhos ativos
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {AVAILABLE_SIZE_OPTIONS.map((sz) => {
                            const active = editingProduct.sizes.includes(sz);
                            return (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => toggleProductSize(sz)}
                                className="h-8 border px-3 font-mono text-xs cursor-pointer"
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

                        {editingProduct.sizes.length > 0 && (
                          <div className="mt-4">
                            <p
                              className="mb-2 text-xs font-semibold uppercase tracking-wider"
                              style={{ color: 'var(--muted)' }}
                            >
                              Estoque real por tamanho
                            </p>
                            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                              {editingProduct.sizes.map((sz) => (
                                <div key={sz}>
                                  <label
                                    className="mb-1 block font-mono text-[11px]"
                                    style={{ color: 'var(--muted)' }}
                                  >
                                    {sz}
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={editingProduct.stockBySize[sz] ?? 0}
                                    onChange={(e) =>
                                      setEditingProduct({
                                        ...editingProduct,
                                        stockBySize: {
                                          ...editingProduct.stockBySize,
                                          [sz]: Math.max(0, parseInt(e.target.value, 10) || 0),
                                        },
                                      })
                                    }
                                    className="h-9 w-full border px-2 font-mono text-sm tabular-nums outline-none focus-ring"
                                    style={{
                                      backgroundColor: 'var(--surface)',
                                      borderColor: 'var(--border)',
                                      color: 'var(--fg)',
                                    }}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Colors */}
                      <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                        <p
                          className="mb-2 text-xs font-semibold uppercase tracking-wider"
                          style={{ color: 'var(--muted)' }}
                        >
                          Cores
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {editingProduct.colors.map((c, idx) => (
                            <span
                              key={`${c.name}-${idx}`}
                              className="inline-flex h-8 items-center gap-2 border px-2.5 text-xs"
                              style={{
                                borderColor: 'var(--border)',
                                backgroundColor: 'var(--surface)',
                              }}
                            >
                              <span
                                className="h-3 w-3 border"
                                style={{
                                  backgroundColor: c.hex,
                                  borderColor: 'var(--border-strong)',
                                }}
                              />
                              <span>{c.name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingProduct({
                                    ...editingProduct,
                                    colors: editingProduct.colors.filter((_, i) => i !== idx),
                                  })
                                }
                                className="opacity-60 hover:opacity-100 cursor-pointer"
                                aria-label={`Remover cor ${c.name}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={newColorName}
                            onChange={(e) => setNewColorName(e.target.value)}
                            placeholder="Nome da cor (ex: Cinza)"
                            className="h-9 flex-1 border px-3 text-xs outline-none focus-ring"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              color: 'var(--fg)',
                            }}
                          />
                          <input
                            type="color"
                            value={newColorHex}
                            onChange={(e) => setNewColorHex(e.target.value)}
                            className="h-9 w-12 border p-1 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                            }}
                            aria-label="Selecionar tom da cor"
                          />
                          <button
                            type="button"
                            onClick={handleAddColor}
                            className="h-9 border px-4 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                            style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                          >
                            Adicionar cor
                          </button>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.isNew)}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, isNew: e.target.checked })
                          }
                          className="h-4 w-4 accent-current"
                        />
                        <span>Destacar como novidade</span>
                      </label>

                      <div className="flex gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={saving}
                          className="h-11 px-6 text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer focus-ring"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                        >
                          {saving ? 'Salvando...' : 'Salvar peça'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProduct(null)}
                          className="h-11 border px-5 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                          style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* TAB: PEDIDOS */}
              {tab === 'pedidos' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="font-display text-lg font-semibold">Pedidos recebidos</h3>
                    <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                      Todos os pedidos feitos pelos clientes no site aparecem aqui em tempo real,
                      além da mensagem pronta no WhatsApp.
                    </p>
                  </div>

                  {orders.length === 0 ? (
                    <div
                      className="border p-10 text-center text-sm"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--muted)',
                      }}
                    >
                      Nenhum pedido recebido ainda.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orders.map((order) => {
                        const expanded = expandedOrderId === order.id;
                        const msg = buildOrderWhatsAppMessage(order, settings);
                        return (
                          <div
                            key={order.id}
                            className="border"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                              <div>
                                <div className="flex items-center gap-2.5">
                                  <span className="font-mono text-sm font-semibold">
                                    #{order.number}
                                  </span>
                                  <span className="text-sm font-medium">{order.customer.name}</span>
                                </div>
                                <p
                                  className="mt-0.5 font-mono text-[11px]"
                                  style={{ color: 'var(--muted)' }}
                                >
                                  {formatDateTime(order.createdAt)} ·{' '}
                                  {getPaymentLabel(order.paymentMethod)} ·{' '}
                                  {formatCurrency(order.total)}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  value={order.status}
                                  onChange={(e) =>
                                    void updateOrderStatus(order.id, e.target.value as OrderStatus)
                                  }
                                  aria-label={`Status do pedido ${order.number}`}
                                  className="h-9 border px-2.5 text-xs font-medium uppercase tracking-wider outline-none cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--bg)',
                                    borderColor: 'var(--border-strong)',
                                    color: 'var(--fg)',
                                  }}
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st.key} value={st.key}>
                                      {st.label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => setExpandedOrderId(expanded ? null : order.id)}
                                  className="h-9 border px-3 text-xs font-medium cursor-pointer"
                                  style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                                >
                                  {expanded ? 'Ocultar' : 'Detalhes'}
                                </button>
                              </div>
                            </div>

                            {expanded && (
                              <div
                                className="space-y-4 border-t p-4 text-xs"
                                style={{
                                  backgroundColor: 'var(--bg)',
                                  borderColor: 'var(--border)',
                                }}
                              >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                  <div>
                                    <p
                                      className="font-semibold uppercase tracking-wider"
                                      style={{ color: 'var(--muted)' }}
                                    >
                                      Itens
                                    </p>
                                    <ul className="mt-2 space-y-1.5">
                                      {order.items.map((item) => (
                                        <li key={item.key} className="flex justify-between gap-2">
                                          <span>
                                            {item.quantity}x {item.name} ({item.size} /{' '}
                                            {item.colorName})
                                          </span>
                                          <span className="font-mono tabular-nums">
                                            {formatCurrency(item.unitPrice * item.quantity)}
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div>
                                    <p
                                      className="font-semibold uppercase tracking-wider"
                                      style={{ color: 'var(--muted)' }}
                                    >
                                      Entrega e contato
                                    </p>
                                    <p className="mt-2">{order.customer.phone}</p>
                                    {order.customer.email && <p>{order.customer.email}</p>}
                                    <p className="mt-1" style={{ color: 'var(--muted)' }}>
                                      {order.address.street}, {order.address.number}{' '}
                                      {order.address.complement
                                        ? `- ${order.address.complement}`
                                        : ''}{' '}
                                      — {order.address.neighborhood}, {order.address.cityState} (
                                      {order.address.cep})
                                    </p>
                                  </div>
                                </div>

                                <div
                                  className="flex flex-wrap items-center gap-2 border-t pt-3"
                                  style={{ borderColor: 'var(--border)' }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyOrderMsg(order)}
                                    className="inline-flex h-8 items-center gap-1.5 border px-3 cursor-pointer"
                                    style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                                  >
                                    <Copy className="h-3 w-3" />
                                    <span>Copiar mensagem</span>
                                  </button>
                                  <a
                                    href={buildWhatsAppUrl(order.customer.phone, msg)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-8 items-center gap-1.5 border px-3"
                                    style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                                  >
                                    <span>Chamar cliente no WhatsApp</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                  {order.status === 'cancelado' && !order.stockRestored && (
                                    <button
                                      type="button"
                                      onClick={() => void restoreOrderStock(order.id)}
                                      className="inline-flex h-8 items-center gap-1.5 border px-3 cursor-pointer"
                                      style={{
                                        borderColor: 'var(--border-strong)',
                                        color: 'var(--fg)',
                                      }}
                                    >
                                      <RotateCcw className="h-3 w-3" />
                                      <span>Devolver estoque</span>
                                    </button>
                                  )}
                                  {order.stockRestored && (
                                    <span style={{ color: 'var(--muted)' }}>
                                      Estoque já devolvido.
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: CONFIGURAÇÕES */}
              {tab === 'config' && (
                <form
                  onSubmit={(e) => void handleSaveSettings(e)}
                  className="max-w-3xl space-y-6"
                >
                  <div>
                    <h3 className="font-display text-lg font-semibold">Configurações da loja</h3>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                      Salvas online: qualquer pessoa que abrir ou atualizar o site verá estas
                      configurações imediatamente.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Nome da loja
                      </label>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        WhatsApp (DDI + DDD + número)
                      </label>
                      <input
                        type="text"
                        value={draftWhatsapp}
                        onChange={(e) => setDraftWhatsapp(e.target.value.replace(/\D/g, ''))}
                        placeholder="5511999999999"
                        className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Subtítulo da vitrine
                      </label>
                      <input
                        type="text"
                        value={draftTagline}
                        onChange={(e) => setDraftTagline(e.target.value)}
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Chave PIX
                      </label>
                      <input
                        type="text"
                        value={draftPixKey}
                        onChange={(e) => setDraftPixKey(e.target.value)}
                        className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Titular da chave PIX
                      </label>
                      <input
                        type="text"
                        value={draftPixHolder}
                        onChange={(e) => setDraftPixHolder(e.target.value)}
                        className="h-10 w-full border px-3 text-sm outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Frete fixo (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={draftFixedShipping}
                        onChange={(e) => setDraftFixedShipping(e.target.value)}
                        className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--muted)' }}>
                        Frete grátis acima de (R$, 0 desativa)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={draftFreeThreshold}
                        onChange={(e) => setDraftFreeThreshold(e.target.value)}
                        className="h-10 w-full border px-3 font-mono text-sm outline-none focus-ring"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--fg)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Coupons */}
                  <div className="border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                    <label
                      className="mb-1 block text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--muted)' }}
                    >
                      Cupons (um por linha no formato CODIGO:PERCENTUAL)
                    </label>
                    <textarea
                      rows={3}
                      value={draftCouponsText}
                      onChange={(e) => setDraftCouponsText(e.target.value)}
                      placeholder="BEMVINDO:10"
                      className="w-full border p-3 font-mono text-sm outline-none focus-ring"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                  </div>

                  {/* Theme palettes */}
                  <div className="border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                    <p
                      className="mb-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--muted)' }}
                    >
                      Cores da loja
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {THEME_PALETTES.map((palette) => {
                        const active = draftThemeId === palette.id;
                        return (
                          <button
                            key={palette.id}
                            type="button"
                            onClick={() => setDraftThemeId(palette.id)}
                            className="flex items-center justify-between border p-3 text-left text-xs cursor-pointer focus-ring"
                            style={{
                              borderColor: active ? 'var(--accent)' : 'var(--border)',
                              backgroundColor: active ? 'var(--surface-elevated)' : 'var(--surface)',
                            }}
                          >
                            <span className="font-medium">{palette.label}</span>
                            <span className="flex items-center gap-1">
                              <span
                                className="h-4 w-4 border"
                                style={{
                                  backgroundColor: palette.bg,
                                  borderColor: 'var(--border-strong)',
                                }}
                              />
                              <span
                                className="h-4 w-4 border"
                                style={{
                                  backgroundColor: palette.accent,
                                  borderColor: 'var(--border-strong)',
                                }}
                              />
                            </span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setDraftThemeId('custom')}
                        className="flex items-center justify-between border p-3 text-left text-xs cursor-pointer focus-ring"
                        style={{
                          borderColor: draftThemeId === 'custom' ? 'var(--accent)' : 'var(--border)',
                          backgroundColor:
                            draftThemeId === 'custom' ? 'var(--surface-elevated)' : 'var(--surface)',
                        }}
                      >
                        <span className="font-medium">Personalizado</span>
                        <span className="flex items-center gap-1">
                          <span
                            className="h-4 w-4 border"
                            style={{
                              backgroundColor: draftCustomBg,
                              borderColor: 'var(--border-strong)',
                            }}
                          />
                          <span
                            className="h-4 w-4 border"
                            style={{
                              backgroundColor: draftCustomAccent,
                              borderColor: 'var(--border-strong)',
                            }}
                          />
                        </span>
                      </button>
                    </div>

                    {draftThemeId === 'custom' && (
                      <div className="mt-3 flex flex-wrap gap-4 text-xs">
                        <label className="flex items-center gap-2">
                          <span style={{ color: 'var(--muted)' }}>Fundo</span>
                          <input
                            type="color"
                            value={draftCustomBg}
                            onChange={(e) => setDraftCustomBg(e.target.value)}
                            className="h-8 w-12 border p-0.5 cursor-pointer"
                            style={{ borderColor: 'var(--border)' }}
                          />
                        </label>
                        <label className="flex items-center gap-2">
                          <span style={{ color: 'var(--muted)' }}>Destaque</span>
                          <input
                            type="color"
                            value={draftCustomAccent}
                            onChange={(e) => setDraftCustomAccent(e.target.value)}
                            className="h-8 w-12 border p-0.5 cursor-pointer"
                            style={{ borderColor: 'var(--border)' }}
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="h-11 px-7 text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer focus-ring"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                  >
                    {saving ? 'Salvando na nuvem...' : 'Salvar configurações'}
                  </button>

                  {isOwnerAdmin && (
                    <div className="border-t pt-6 space-y-3" style={{ borderColor: 'var(--border)' }}>
                      <div>
                        <p
                          className="text-xs font-semibold uppercase tracking-wider"
                          style={{ color: 'var(--muted)' }}
                        >
                          Autorização de e-mail
                        </p>
                        <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                          Adicione e-mails Google autorizados para acessar a Área do lojista com o
                          PIN e gerenciar a loja.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <input
                          type="email"
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          placeholder="email@gmail.com"
                          className="h-10 flex-1 border px-3 text-sm outline-none focus-ring"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--fg)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await addAdminEmail(newAdminEmail);
                            if (res.ok) setNewAdminEmail('');
                            else showToast(res.message);
                          }}
                          className="h-10 border px-4 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                          style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                        >
                          Autorizar e-mail
                        </button>
                      </div>

                      {adminEmails.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {adminEmails.map((em) => (
                            <li
                              key={em}
                              className="flex items-center justify-between border px-3 py-2 text-xs"
                              style={{
                                backgroundColor: 'var(--surface)',
                                borderColor: 'var(--border)',
                              }}
                            >
                              <span className="font-mono">{em}</span>
                              <button
                                type="button"
                                onClick={() => void removeAdminEmail(em)}
                                className="underline cursor-pointer"
                                style={{ color: 'var(--muted)' }}
                              >
                                Remover
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </form>
              )}

              {/* TAB: BACKUP */}
              {tab === 'backup' && (
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h3 className="font-display text-lg font-semibold">Backup em arquivo</h3>
                    <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                      Seus dados já ficam salvos online no Firebase para todos os visitantes. Use o
                      backup em arquivo para manter uma cópia extra de segurança no computador ou
                      celular.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div
                      className="border p-5"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      <p className="font-display text-base font-medium">Exportar dados</p>
                      <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                        Baixa um arquivo .json com {products.length} peça(s), {orders.length}{' '}
                        pedido(s) e suas configurações.
                      </p>
                      <button
                        type="button"
                        onClick={exportBackup}
                        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-ring"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Baixar backup (.json)</span>
                      </button>
                    </div>

                    <div
                      className="border p-5"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      <p className="font-display text-base font-medium">Restaurar dados</p>
                      <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                        Importe um backup gerado anteriormente para restaurar configurações e
                        catálogo na nuvem.
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={(e) => void handleRestoreFile(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 border text-xs font-semibold uppercase tracking-wider cursor-pointer focus-ring"
                        style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Restaurar backup (.json)</span>
                      </button>
                    </div>
                  </div>

                  {backupMessage && (
                    <div
                      className="border p-3 text-xs"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--surface)',
                      }}
                    >
                      {backupMessage.text}
                    </div>
                  )}

                  <div className="border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                      Deseja publicar as 4 peças iniciais de exemplo no banco online?
                    </p>
                    <button
                      type="button"
                      onClick={() => void resetDemoProducts()}
                      className="mt-2 h-9 border px-4 text-xs font-medium cursor-pointer"
                      style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                    >
                      Publicar peças de exemplo
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
