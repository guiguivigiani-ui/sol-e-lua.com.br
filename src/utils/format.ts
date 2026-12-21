import { Order, PaymentMethod, Product, StoreSettings } from '../types/store';

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function maskCEP(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length > 5) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  return digits;
}

export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function isValidCEP(cep: string): boolean {
  return cep.replace(/\D/g, '').length === 8;
}

export function getEffectivePrice(product: Product): number {
  if (
    typeof product.promoPrice === 'number' &&
    product.promoPrice > 0 &&
    product.promoPrice < product.price
  ) {
    return product.promoPrice;
  }
  return product.price;
}

export function hasDiscount(product: Product): boolean {
  return (
    typeof product.promoPrice === 'number' &&
    product.promoPrice > 0 &&
    product.promoPrice < product.price
  );
}

export function getDiscountPercent(product: Product): number {
  if (!hasDiscount(product) || !product.promoPrice) return 0;
  return Math.round(((product.price - product.promoPrice) / product.price) * 100);
}

export function getTotalStock(product: Product): number {
  return product.sizes.reduce((acc, size) => acc + Math.max(0, product.stockBySize[size] ?? 0), 0);
}

export function getSizeStock(product: Product, size: string): number {
  return Math.max(0, product.stockBySize[size] ?? 0);
}

export function getPaymentLabel(method: PaymentMethod): string {
  switch (method) {
    case 'pix':
      return 'PIX';
    case 'credito':
      return 'Cartão de crédito';
    case 'debito':
      return 'Cartão de débito';
    case 'boleto':
      return 'Boleto bancário';
  }
}

export function buildOrderWhatsAppMessage(order: Order, settings: StoreSettings): string {
  const lines: string[] = [
    `*Novo pedido #${order.number} — ${settings.storeName}*`,
    `Data: ${formatDateTime(order.createdAt)}`,
    '',
    '*Itens:*',
  ];

  order.items.forEach((item) => {
    lines.push(
      `• ${item.quantity}x ${item.name} (${item.size} / ${item.colorName}) — ${formatCurrency(item.unitPrice * item.quantity)}`
    );
  });

  lines.push('');
  lines.push(`Subtotal: ${formatCurrency(order.subtotal)}`);
  if (order.discount > 0 && order.couponCode) {
    lines.push(`Desconto (${order.couponCode}): -${formatCurrency(order.discount)}`);
  }
  lines.push(`Frete: ${order.shipping === 0 ? 'Grátis' : formatCurrency(order.shipping)}`);
  lines.push(`*Total: ${formatCurrency(order.total)}*`);
  lines.push('');
  lines.push(`*Pagamento:* ${getPaymentLabel(order.paymentMethod)}`);

  if (order.paymentMethod === 'pix') {
    lines.push(`Chave PIX: ${settings.pixKey || 'A confirmar no atendimento'}`);
    lines.push('Envio o comprovante em seguida para confirmação.');
  } else {
    lines.push('Aguardo o link de pagamento para concluir o pedido.');
  }

  lines.push('');
  lines.push('*Cliente e entrega:*');
  lines.push(`Nome: ${order.customer.name}`);
  lines.push(`WhatsApp: ${order.customer.phone}`);
  if (order.customer.email) {
    lines.push(`E-mail: ${order.customer.email}`);
  }
  const comp = order.address.complement ? `, ${order.address.complement}` : '';
  lines.push(
    `Endereço: ${order.address.street}, ${order.address.number}${comp} — ${order.address.neighborhood}`
  );
  lines.push(`${order.address.cityState} — CEP ${order.address.cep}`);

  if (order.notes?.trim()) {
    lines.push('');
    lines.push(`Observações: ${order.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  if (!cleanPhone) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
}

export function compressImageFile(file: File, maxDimension = 960, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#080808';
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#080808' : '#f5f5f5';
}

export function parseCouponsText(text: string): { code: string; percent: number }[] {
  return text
    .split(/[\n,;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [rawCode, rawPercent] = entry.split(':');
      const code = (rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
      const percent = Math.min(90, Math.max(1, parseInt((rawPercent || '').trim(), 10) || 0));
      return { code, percent };
    })
    .filter((c) => c.code.length > 0 && c.percent > 0);
}

export function couponsToText(coupons: { code: string; percent: number }[]): string {
  return coupons.map((c) => `${c.code}:${c.percent}`).join('\n');
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
