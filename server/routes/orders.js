import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  calculateOrderTotals,
  generateOrderNumber,
  isValidAlgerianPhone,
  normalizeAlgerianPhone,
} from '../utils/algeria.js';

export function createOrdersRouter(db) {
  const router = Router();

  router.post('/promo/validate', async (req, res, next) => {
    try {
      const { code, subtotalDzd } = req.body;
      if (!code || !code.trim()) {
        return res.status(400).json({ error: 'Promo code is required' });
      }

      const [rows] = await db.query(
        `SELECT * FROM promo_codes
         WHERE code = ? AND is_active = 1
           AND (expires_at IS NULL OR expires_at > NOW())
           AND (max_uses IS NULL OR used_count < max_uses)
         LIMIT 1`,
        [code.trim().toUpperCase()]
      );

      if (rows.length === 0) {
        return res.status(404).json({ error: 'Invalid or expired promo code' });
      }

      const promo = rows[0];
      if (Number(subtotalDzd || 0) < Number(promo.min_order_dzd)) {
        return res.status(400).json({
          error: `Minimum order of ${promo.min_order_dzd} DA required`,
          minOrderDzd: promo.min_order_dzd,
        });
      }

      return res.json({
        promo: {
          code: promo.code,
          discount_type: promo.discount_type,
          discount_value: promo.discount_value,
          min_order_dzd: promo.min_order_dzd,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/orders', optionalAuth, async (req, res, next) => {
    const {
      customerName,
      customerPhone,
      customerEmail,
      wilayaCode,
      commune,
      address,
      deliveryType = 'home',
      paymentMethod = 'cod',
      paymentReference,
      promoCode,
      notes,
      items,
    } = req.body;

    if (!customerName || customerName.trim().length < 2) {
      return res.status(400).json({ error: 'Full name is required' });
    }
    if (!isValidAlgerianPhone(customerPhone)) {
      return res.status(400).json({
        error: 'Valid Algerian mobile phone number is required (05/06/07xxxxxxxx)',
      });
    }
    if (!wilayaCode) {
      return res.status(400).json({ error: 'Wilaya is required' });
    }
    if (!commune || commune.trim().length < 2) {
      return res.status(400).json({ error: 'Commune is required' });
    }
    if (!address || address.trim().length < 4) {
      return res.status(400).json({ error: 'Delivery address is required' });
    }
    if (!['home', 'stopdesk'].includes(deliveryType)) {
      return res.status(400).json({ error: 'Invalid delivery type' });
    }
    if (!['cod', 'baridimob', 'cib'].includes(paymentMethod)) {
      return res.status(400).json({ error: 'Invalid payment method' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [wilayaRows] = await conn.query(
        'SELECT * FROM wilayas WHERE code = ? AND is_active = 1 LIMIT 1',
        [wilayaCode]
      );
      if (wilayaRows.length === 0) {
        await conn.rollback();
        return res.status(400).json({ error: 'Selected wilaya is not available' });
      }
      const wilaya = wilayaRows[0];

      const verifiedItems = [];
      for (const reqItem of items) {
        const productId = Number(reqItem.productId);
        const qty = Number(reqItem.quantity);
        if (!Number.isInteger(productId) || !Number.isInteger(qty) || qty < 1) {
          await conn.rollback();
          return res.status(400).json({ error: 'Invalid cart item quantity' });
        }

        const [prodRows] = await conn.query(
          'SELECT id, name_fr, price_dzd, stock, is_active FROM products WHERE id = ? FOR UPDATE',
          [productId]
        );
        if (prodRows.length === 0 || !prodRows[0].is_active) {
          await conn.rollback();
          return res.status(404).json({ error: `Product #${productId} is unavailable` });
        }
        const prod = prodRows[0];
        if (prod.stock < qty) {
          await conn.rollback();
          return res.status(409).json({
            error: `Insufficient stock for ${prod.name_fr} (${prod.stock} remaining)`,
          });
        }

        verifiedItems.push({
          productId: prod.id,
          productName: prod.name_fr,
          shade: reqItem.shade || null,
          unitPriceDzd: prod.price_dzd,
          quantity: qty,
          lineTotalDzd: prod.price_dzd * qty,
        });
      }

      let promo = null;
      if (promoCode && promoCode.trim()) {
        const [promoRows] = await conn.query(
          `SELECT * FROM promo_codes
           WHERE code = ? AND is_active = 1
             AND (expires_at IS NULL OR expires_at > NOW())
             AND (max_uses IS NULL OR used_count < max_uses)
           FOR UPDATE`,
          [promoCode.trim().toUpperCase()]
        );
        if (promoRows.length === 0) {
          await conn.rollback();
          return res.status(400).json({ error: 'Promo code is invalid or expired' });
        }
        promo = promoRows[0];
      }

      let totals;
      try {
        totals = calculateOrderTotals({
          items: verifiedItems,
          wilaya,
          deliveryType,
          promo,
        });
      } catch (calcErr) {
        await conn.rollback();
        return res.status(400).json({ error: calcErr.message });
      }

      const orderNumber = generateOrderNumber();
      const normalizedPhone = normalizeAlgerianPhone(customerPhone);

      const [orderResult] = await conn.query(
        `INSERT INTO orders (
           order_number, user_id, customer_name, customer_phone, customer_email,
           wilaya_code, commune, address, delivery_type, payment_method, payment_reference,
           subtotal_dzd, shipping_fee_dzd, discount_dzd, total_dzd, promo_code, status, notes
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [
          orderNumber,
          req.user?.id || null,
          customerName.trim(),
          normalizedPhone,
          customerEmail ? customerEmail.trim().toLowerCase() : null,
          wilaya.code,
          commune.trim(),
          address.trim(),
          deliveryType,
          paymentMethod,
          paymentReference ? paymentReference.trim() : null,
          totals.subtotalDzd,
          totals.shippingFeeDzd,
          totals.discountDzd,
          totals.totalDzd,
          promo ? promo.code : null,
          notes ? notes.trim() : null,
        ]
      );

      const orderId = orderResult.insertId;

      for (const item of verifiedItems) {
        await conn.query(
          `INSERT INTO order_items (order_id, product_id, product_name, shade, unit_price_dzd, quantity, line_total_dzd)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.productId,
            item.productName,
            item.shade,
            item.unitPriceDzd,
            item.quantity,
            item.lineTotalDzd,
          ]
        );
        await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [
          item.quantity,
          item.productId,
        ]);
      }

      if (promo) {
        await conn.query('UPDATE promo_codes SET used_count = used_count + 1 WHERE id = ?', [
          promo.id,
        ]);
      }

      await conn.commit();

      return res.status(201).json({
        order: {
          id: orderId,
          orderNumber,
          status: 'pending',
          wilayaName: wilaya.name_fr,
          estimatedDays: wilaya.estimated_days,
          ...totals,
          items: verifiedItems,
        },
      });
    } catch (err) {
      await conn.rollback();
      return next(err);
    } finally {
      conn.release();
    }
  });

  router.get('/orders/track', async (req, res, next) => {
    try {
      const { orderNumber, phone } = req.query;
      if (!orderNumber || !phone) {
        return res.status(400).json({ error: 'Order number and phone are required' });
      }

      const normalizedPhone = normalizeAlgerianPhone(phone);
      const [orders] = await db.query(
        `SELECT o.*, w.name_fr AS wilaya_name_fr, w.name_ar AS wilaya_name_ar, w.estimated_days
         FROM orders o
         JOIN wilayas w ON w.code = o.wilaya_code
         WHERE o.order_number = ? AND o.customer_phone = ?
         LIMIT 1`,
        [orderNumber.trim().toUpperCase(), normalizedPhone]
      );

      if (orders.length === 0) {
        return res.status(404).json({ error: 'Order not found for this phone number' });
      }

      const order = orders[0];
      const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);

      return res.json({ order: { ...order, items } });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/orders/my', requireAuth, async (req, res, next) => {
    try {
      const [orders] = await db.query(
        `SELECT o.*, w.name_fr AS wilaya_name_fr, w.name_ar AS wilaya_name_ar
         FROM orders o
         JOIN wilayas w ON w.code = o.wilaya_code
         WHERE o.user_id = ?
         ORDER BY o.created_at DESC`,
        [req.user.id]
      );
      return res.json({ orders });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
