export function normalizeWhatsAppPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `20${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppUrl(phone, message = '') {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) return '';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

export function buildOrderConfirmMessage(order, { lang = 'en', formatPrice } = {}) {
  const itemsText = Array.isArray(order?.items)
    ? order.items
        .map(
          (i) =>
            `• ${i.product_name} (${i.color || ''} / ${i.size || ''}) x${i.quantity}`
        )
        .join('\n')
    : '';

  const totalText = formatPrice ? formatPrice(order.total) : `${order.total} EGP`;

  if (lang === 'ar') {
    return [
      `أهلاً ${order.customer_name || ''} 👋`,
      `معاك متجر Avero لتأكيد طلبك رقم *${order.order_number}*`,
      itemsText ? `\nالمنتجات:\n${itemsText}` : '',
      `\nالإجمالي عند الاستلام: *${totalText}*`,
      `العنوان: ${order.governorate || ''} - ${order.address || ''}`,
      `\nممكن تأكد علينا الطلب؟`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Hi ${order.customer_name || ''} 👋`,
    `This is Avero confirming your order *${order.order_number}*`,
    itemsText ? `\nItems:\n${itemsText}` : '',
    `\nTotal (Cash on Delivery): *${totalText}*`,
    `Address: ${order.governorate || ''} - ${order.address || ''}`,
    `\nPlease reply to confirm your order.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildCustomerOrderInquiryMessage(order, lang = 'en') {
  if (lang === 'ar') {
    return `أهلاً Avero، حابب أأكد طلبي رقم ${order?.order_number || ''}.`;
  }
  return `Hi Avero, I would like to confirm my order ${order?.order_number || ''}.`;
}
