import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';

function parseJsonField(val) {
  if (!val) return null;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return null;
    }
  }
  return val;
}

function formatProduct(row) {
  return {
    ...row,
    shades: parseJsonField(row.shades_json),
    gallery: parseJsonField(row.gallery_json),
  };
}

export function createProductsRouter(db) {
  const router = Router();

  router.get('/categories', async (_req, res, next) => {
    try {
      const [rows] = await db.query(
        `SELECT c.*, COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
         GROUP BY c.id
         ORDER BY c.sort_order ASC`
      );
      res.json({ categories: rows });
    } catch (err) {
      next(err);
    }
  });

  router.get('/', async (req, res, next) => {
    try {
      const { category, search, featured, bestseller, sort, minPrice, maxPrice } = req.query;

      const conditions = ['p.is_active = 1'];
      const params = [];

      if (category && category !== 'all') {
        conditions.push('c.slug = ?');
        params.push(category);
      }

      if (featured === '1' || featured === 'true') {
        conditions.push('p.is_featured = 1');
      }

      if (bestseller === '1' || bestseller === 'true') {
        conditions.push('p.is_bestseller = 1');
      }

      if (minPrice) {
        conditions.push('p.price_dzd >= ?');
        params.push(Number(minPrice));
      }

      if (maxPrice) {
        conditions.push('p.price_dzd <= ?');
        params.push(Number(maxPrice));
      }

      if (search && search.trim()) {
        const term = `%${search.trim()}%`;
        conditions.push(
          '(p.name_fr LIKE ? OR p.name_ar LIKE ? OR p.name_en LIKE ? OR p.brand LIKE ? OR p.ingredients LIKE ?)'
        );
        params.push(term, term, term, term, term);
      }

      const sortMap = {
        price_asc: 'p.price_dzd ASC',
        price_desc: 'p.price_dzd DESC',
        rating: 'p.rating_avg DESC, p.review_count DESC',
        newest: 'p.created_at DESC',
        featured: 'p.is_featured DESC, p.is_bestseller DESC, p.id ASC',
      };
      const orderBy = sortMap[sort] || sortMap.featured;

      const [rows] = await db.query(
        `SELECT p.*, c.slug AS category_slug, c.name_fr AS category_name_fr,
                c.name_ar AS category_name_ar, c.name_en AS category_name_en
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE ${conditions.join(' AND ')}
         ORDER BY ${orderBy}`,
        params
      );

      res.json({ products: rows.map(formatProduct) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:slug', async (req, res, next) => {
    try {
      const [rows] = await db.query(
        `SELECT p.*, c.slug AS category_slug, c.name_fr AS category_name_fr,
                c.name_ar AS category_name_ar, c.name_en AS category_name_en
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ? AND p.is_active = 1
         LIMIT 1`,
        [req.params.slug]
      );

      if (rows.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const product = formatProduct(rows[0]);
      const [reviews] = await db.query(
        `SELECT id, author_name, rating, comment, is_verified, created_at
         FROM reviews
         WHERE product_id = ?
         ORDER BY created_at DESC`,
        [product.id]
      );

      return res.json({ product, reviews });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:slug/reviews', optionalAuth, async (req, res, next) => {
    const conn = await db.getConnection();
    try {
      const { authorName, rating, comment } = req.body;
      const numericRating = Number(rating);

      if (!authorName || authorName.trim().length < 2) {
        return res.status(400).json({ error: 'Author name is required' });
      }
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5' });
      }
      if (!comment || comment.trim().length < 5) {
        return res.status(400).json({ error: 'Review comment is too short' });
      }

      await conn.beginTransaction();
      const [products] = await conn.query(
        'SELECT id FROM products WHERE slug = ? AND is_active = 1 LIMIT 1',
        [req.params.slug]
      );
      if (products.length === 0) {
        await conn.rollback();
        return res.status(404).json({ error: 'Product not found' });
      }

      const productId = products[0].id;
      await conn.query(
        `INSERT INTO reviews (product_id, user_id, author_name, rating, comment, is_verified)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [productId, req.user?.id || null, authorName.trim(), numericRating, comment.trim()]
      );

      const [stats] = await conn.query(
        'SELECT ROUND(AVG(rating), 2) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?',
        [productId]
      );
      await conn.query(
        'UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?',
        [stats[0].avg_rating || 5, stats[0].cnt, productId]
      );

      await conn.commit();
      return res.status(201).json({ message: 'Review added', stats: stats[0] });
    } catch (err) {
      await conn.rollback();
      return next(err);
    } finally {
      conn.release();
    }
  });

  return router;
}
