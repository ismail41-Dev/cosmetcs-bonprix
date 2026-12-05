import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export function createAdminRouter(db) {
  const router = Router();
  router.use(requireAuth, requireAdmin);

  router.get('/dashboard', async (_req, res, next) => {
    try {
      const [[summary]] = await db.query(
        `SELECT
           COUNT(*) AS total_orders,
           SUM(CASE WHEN status != 'cancelled' THEN total_dzd ELSE 0 END) AS total_revenue_dzd,
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
           SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders
         FROM orders`
      );

      const [lowStock] = await db.query(
        'SELECT id, sku, name_fr, stock, price_dzd FROM products WHERE is_active = 1 AND stock <= 15 ORDER BY stock ASC LIMIT 10'
      );

      const [topWilayas] = await db.query(
        `SELECT w.code, w.name_fr, COUNT(o.id) AS orders_count, SUM(o.total_dzd) AS revenue_dzd
         FROM orders o
         JOIN wilayas w ON w.code = o.wilaya_code
         WHERE o.status != 'cancelled'
         GROUP BY w.code, w.name_fr
         ORDER BY orders_count DESC
         LIMIT 5`
      );

      res.json({ summary, lowStock, topWilayas });
    } catch (err) {
      next(err);
    }
  });

  router.get('/orders', async (req, res, next) => {
    try {
      const { status } = req.query;
      const params = [];
      let where = '';
      if (status && status !== 'all') {
        where = 'WHERE o.status = ?';
        params.push(status);
      }

      const [orders] = await db.query(
        `SELECT o.*, w.name_fr AS wilaya_name_fr
         FROM orders o
         JOIN wilayas w ON w.code = o.wilaya_code
         ${where}
         ORDER BY o.created_at DESC
         LIMIT 100`,
        params
      );

      if (orders.length > 0) {
        const orderIds = orders.map((o) => o.id);
        const [items] = await db.query(
          `SELECT * FROM order_items WHERE order_id IN (${orderIds.map(() => '?').join(',')})`,
          orderIds
        );
        const byOrder = new Map();
        for (const item of items) {
          if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
          byOrder.get(item.order_id).push(item);
        }
        for (const o of orders) {
          o.items = byOrder.get(o.id) || [];
        }
      }

      res.json({ orders });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/orders/:id/status', async (req, res, next) => {
    const { status } = req.body;
    const allowed = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query('SELECT id, status FROM orders WHERE id = ? FOR UPDATE', [
        req.params.id,
      ]);
      if (rows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ error: 'Order not found' });
      }

      const prevStatus = rows[0].status;
      if (prevStatus !== 'cancelled' && status === 'cancelled') {
        // Restore product stock when an active order is cancelled
        const [items] = await conn.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL',
          [req.params.id]
        );
        for (const item of items) {
          await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [
            item.quantity,
            item.product_id,
          ]);
        }
      }

      await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
      await conn.commit();
      return res.json({ message: 'Status updated', status });
    } catch (err) {
      await conn.rollback();
      return next(err);
    } finally {
      conn.release();
    }
  });

  router.get('/products', async (_req, res, next) => {
    try {
      const [products] = await db.query(
        `SELECT p.*, c.name_fr AS category_name_fr
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.id DESC`
      );
      res.json({ products });
    } catch (err) {
      next(err);
    }
  });

  router.post('/products', async (req, res, next) => {
    try {
      const {
        categoryId,
        slug,
        sku,
        brand = 'Yasmine Beauté',
        nameFr,
        nameAr,
        nameEn,
        subtitleFr = '',
        descriptionFr,
        descriptionAr = '',
        descriptionEn = '',
        ingredients = '',
        skinType = 'Tous types de peaux',
        volumeLabel = '50 ml',
        priceDzd,
        compareAtDzd = null,
        stock = 20,
        imageUrl = '/images/skincare-serum.jpg',
        shades = null,
        isFeatured = false,
        isBestseller = false,
      } = req.body;

      if (!categoryId || !nameFr || !priceDzd) {
        return res.status(400).json({ error: 'Category, French name, and price in DZD are required' });
      }

      const finalSlug =
        slug ||
        `${nameFr
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
      const finalSku = sku || `YB-${Date.now().toString().slice(-6)}`;

      const [result] = await db.query(
        `INSERT INTO products (
           category_id, slug, sku, brand, name_fr, name_ar, name_en,
           subtitle_fr, description_fr, description_ar, description_en,
           ingredients, skin_type, volume_label, price_dzd, compare_at_dzd,
           stock, image_url, shades_json, is_featured, is_bestseller, is_active
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          Number(categoryId),
          finalSlug,
          finalSku,
          brand,
          nameFr.trim(),
          (nameAr || nameFr).trim(),
          (nameEn || nameFr).trim(),
          subtitleFr,
          descriptionFr || nameFr,
          descriptionAr || descriptionFr || nameFr,
          descriptionEn || descriptionFr || nameFr,
          ingredients,
          skinType,
          volumeLabel,
          Number(priceDzd),
          compareAtDzd ? Number(compareAtDzd) : null,
          Number(stock),
          imageUrl,
          shades ? JSON.stringify(shades) : null,
          isFeatured ? 1 : 0,
          isBestseller ? 1 : 0,
        ]
      );

      return res.status(201).json({ id: result.insertId, slug: finalSlug });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/products/:id', async (req, res, next) => {
    try {
      const {
        categoryId,
        sku,
        brand,
        nameFr,
        nameAr,
        nameEn,
        subtitleFr,
        descriptionFr,
        descriptionAr,
        descriptionEn,
        ingredients,
        skinType,
        volumeLabel,
        priceDzd,
        compareAtDzd,
        stock,
        imageUrl,
        isActive,
        isFeatured,
        isBestseller,
      } = req.body;

      const hasCompareAt = compareAtDzd !== undefined;
      const compareAtVal =
        compareAtDzd === null || compareAtDzd === '' ? null : Number(compareAtDzd);

      const [result] = await db.query(
        `UPDATE products
         SET category_id = COALESCE(?, category_id),
             sku = COALESCE(?, sku),
             brand = COALESCE(?, brand),
             name_fr = COALESCE(?, name_fr),
             name_ar = COALESCE(?, name_ar),
             name_en = COALESCE(?, name_en),
             subtitle_fr = COALESCE(?, subtitle_fr),
             description_fr = COALESCE(?, description_fr),
             description_ar = COALESCE(?, description_ar),
             description_en = COALESCE(?, description_en),
             ingredients = COALESCE(?, ingredients),
             skin_type = COALESCE(?, skin_type),
             volume_label = COALESCE(?, volume_label),
             price_dzd = COALESCE(?, price_dzd),
             compare_at_dzd = CASE WHEN ? THEN ? ELSE compare_at_dzd END,
             stock = COALESCE(?, stock),
             image_url = COALESCE(?, image_url),
             is_active = COALESCE(?, is_active),
             is_featured = COALESCE(?, is_featured),
             is_bestseller = COALESCE(?, is_bestseller)
         WHERE id = ?`,
        [
          categoryId !== undefined ? Number(categoryId) : null,
          sku !== undefined ? String(sku).trim() : null,
          brand !== undefined ? String(brand).trim() : null,
          nameFr !== undefined ? String(nameFr).trim() : null,
          nameAr !== undefined ? String(nameAr).trim() : null,
          nameEn !== undefined ? String(nameEn).trim() : null,
          subtitleFr !== undefined ? subtitleFr : null,
          descriptionFr !== undefined ? descriptionFr : null,
          descriptionAr !== undefined ? descriptionAr : null,
          descriptionEn !== undefined ? descriptionEn : null,
          ingredients !== undefined ? ingredients : null,
          skinType !== undefined ? skinType : null,
          volumeLabel !== undefined ? volumeLabel : null,
          priceDzd !== undefined ? Number(priceDzd) : null,
          hasCompareAt ? 1 : 0,
          hasCompareAt ? compareAtVal : null,
          stock !== undefined ? Number(stock) : null,
          imageUrl !== undefined ? imageUrl : null,
          isActive !== undefined ? (isActive ? 1 : 0) : null,
          isFeatured !== undefined ? (isFeatured ? 1 : 0) : null,
          isBestseller !== undefined ? (isBestseller ? 1 : 0) : null,
          req.params.id,
        ]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.json({ message: 'Product updated' });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/products/:id', async (req, res, next) => {
    try {
      const [result] = await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.json({ message: 'Product removed', id: Number(req.params.id) });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/wilayas/:code', async (req, res, next) => {
    try {
      const { homeFeeDzd, stopdeskFeeDzd, estimatedDays, isActive } = req.body;
      await db.query(
        `UPDATE wilayas
         SET home_fee_dzd = COALESCE(?, home_fee_dzd),
             stopdesk_fee_dzd = COALESCE(?, stopdesk_fee_dzd),
             estimated_days = COALESCE(?, estimated_days),
             is_active = COALESCE(?, is_active)
         WHERE code = ?`,
        [
          homeFeeDzd !== undefined ? Number(homeFeeDzd) : null,
          stopdeskFeeDzd !== undefined ? Number(stopdeskFeeDzd) : null,
          estimatedDays || null,
          isActive !== undefined ? (isActive ? 1 : 0) : null,
          req.params.code,
        ]
      );
      return res.json({ message: 'Wilaya shipping updated' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
