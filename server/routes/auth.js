import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth, signToken } from '../middleware/auth.js';
import { isValidAlgerianPhone, normalizeAlgerianPhone } from '../utils/algeria.js';

export function createAuthRouter(db) {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const { fullName, email, phone, password, wilayaCode, commune, address } = req.body;

      if (!fullName || fullName.trim().length < 2) {
        return res.status(400).json({ error: 'Full name is required' });
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Valid email is required' });
      }
      if (!isValidAlgerianPhone(phone)) {
        return res.status(400).json({ error: 'Valid Algerian mobile phone required (05/06/07...)' });
      }
      if (!password || password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedPhone = normalizeAlgerianPhone(phone);

      const [existing] = await db.query('SELECT id FROM users WHERE email = ? LIMIT 1', [
        normalizedEmail,
      ]);
      if (existing.length > 0) {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const [result] = await db.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, wilaya_code, commune, address)
         VALUES (?, ?, ?, ?, 'customer', ?, ?, ?)`,
        [
          fullName.trim(),
          normalizedEmail,
          normalizedPhone,
          passwordHash,
          wilayaCode || null,
          commune || null,
          address || null,
        ]
      );

      const user = {
        id: result.insertId,
        full_name: fullName.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        role: 'customer',
        wilaya_code: wilayaCode || null,
        commune: commune || null,
        address: address || null,
      };

      const token = signToken(user);
      return res.status(201).json({ token, user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const [rows] = await db.query(
        `SELECT id, full_name, email, phone, password_hash, role, wilaya_code, commune, address
         FROM users WHERE email = ? LIMIT 1`,
        [email.trim().toLowerCase()]
      );

      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const userRow = rows[0];
      const ok = await bcrypt.compare(password, userRow.password_hash);
      if (!ok) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const { password_hash: _ignored, ...safeUser } = userRow;
      const token = signToken(safeUser);
      return res.json({ token, user: safeUser });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const [rows] = await db.query(
        `SELECT id, full_name, email, phone, role, wilaya_code, commune, address, created_at
         FROM users WHERE id = ? LIMIT 1`,
        [req.user.id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.json({ user: rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
