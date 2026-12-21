import React from 'react';
import { Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { QuickNavKey } from './Header';

interface FooterProps {
  onSelectNav: (nav: QuickNavKey) => void;
  onOpenAdmin: () => void;
}

export function Footer({ onSelectNav, onOpenAdmin }: FooterProps) {
  const { settings } = useStore();

  const jump = (key: QuickNavKey) => {
    onSelectNav(key);
    const el = document.getElementById('vitrine');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer
      className="border-t"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
        color: 'var(--fg)',
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-base font-bold tracking-[0.18em] uppercase">
              {settings.storeName}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              {settings.storeTagline}
            </p>
            <p className="mt-4 font-mono text-xs" style={{ color: 'var(--muted)' }}>
              Atendimento e pedidos via WhatsApp
              {settings.whatsapp ? ` · +${settings.whatsapp}` : ''}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Navegação
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => jump('vitrine')} className="hover:underline cursor-pointer">
                  Vitrine
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('novidades')} className="hover:underline cursor-pointer">
                  Novidades
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('promocoes')} className="hover:underline cursor-pointer">
                  Promoções
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('favoritos')} className="hover:underline cursor-pointer">
                  Favoritos
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Sobre esta loja
            </p>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
              Configurações, catálogo e pedidos ficam sincronizados na nuvem para todos os
              visitantes. Pagamentos via PIX exibem a chave manual e confirmação pelo WhatsApp;
              cartão e boleto seguem por link combinado no atendimento. Frete com valor fixo e sem
              avaliações fictícias.
            </p>
          </div>
        </div>

        <div
          className="mt-10 flex flex-col items-start justify-between gap-4 border-t pt-6 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--border)' }}
        >
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            © {new Date().getFullYear()} {settings.storeName}. Todos os direitos reservados.
          </p>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex h-9 items-center gap-2 border px-3.5 text-xs font-medium tracking-wider uppercase transition-colors hover:opacity-85 cursor-pointer focus-ring"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--fg)',
            }}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Área do lojista</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
