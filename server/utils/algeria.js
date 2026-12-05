/**
 * Algeria-specific validation, phone normalization, and order pricing helpers.
 */

export function normalizeAlgerianPhone(rawPhone = '') {
  const cleaned = String(rawPhone).replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+213')) {
    return '0' + cleaned.slice(4);
  }
  if (cleaned.startsWith('00213')) {
    return '0' + cleaned.slice(5);
  }
  return cleaned;
}

export function isValidAlgerianPhone(rawPhone = '') {
  const normalized = normalizeAlgerianPhone(rawPhone);
  // Algerian mobile numbers: 05xx, 06xx, 07xx (10 digits total)
  return /^0[567]\d{8}$/.test(normalized);
}

export function generateOrderNumber(date = new Date()) {
  const year = date.getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `YB-${year}-${rand}`;
}

export function calculateOrderTotals({ items, wilaya, deliveryType, promo }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Order must contain at least one item');
  }
  if (!wilaya) {
    throw new Error('Valid Algerian wilaya is required');
  }

  const subtotalDzd = items.reduce(
    (sum, item) => sum + Number(item.unitPriceDzd) * Number(item.quantity),
    0
  );

  let shippingFeeDzd =
    deliveryType === 'stopdesk'
      ? Number(wilaya.stopdesk_fee_dzd)
      : Number(wilaya.home_fee_dzd);

  let discountDzd = 0;

  if (promo) {
    if (subtotalDzd < Number(promo.min_order_dzd || 0)) {
      throw new Error(`Minimum order of ${promo.min_order_dzd} DA required for this promo code`);
    }
    if (promo.discount_type === 'percent') {
      discountDzd = Math.round((subtotalDzd * Number(promo.discount_value)) / 100);
    } else if (promo.discount_type === 'fixed') {
      discountDzd = Math.min(subtotalDzd, Number(promo.discount_value));
    } else if (promo.discount_type === 'free_shipping') {
      shippingFeeDzd = 0;
    }
  }

  const totalDzd = Math.max(0, subtotalDzd - discountDzd + shippingFeeDzd);

  return {
    subtotalDzd,
    shippingFeeDzd,
    discountDzd,
    totalDzd,
  };
}
