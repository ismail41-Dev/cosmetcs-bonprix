import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function initDatabase() {
  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || 3306);
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'yasmine_beaute';

  console.log(`Connecting to MySQL at ${host}:${port} as ${user}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  try {
    const schemaSql = (await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8')).replace(/^\uFEFF/, '');
    console.log('Running schema.sql...');
    await conn.query(schemaSql);

    await conn.changeUser({ database });

    const seedSql = (await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8')).replace(/^\uFEFF/, '');
    console.log('Running seed.sql (58 wilayas, categories, products, promo codes)...');
    await conn.query(seedSql);

    // Seed default admin & demo customer accounts securely using bcrypt
    const adminHash = await bcrypt.hash('Admin123!', 10);
    const clientHash = await bcrypt.hash('Client123!', 10);

    await conn.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, wilaya_code, commune, address)
       VALUES (?, ?, ?, ?, 'admin', '16', 'Hydra', '12 Rue Didouche Mourad')
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
      ['Admin Yasmine Beauté', 'admin@yasminebeaute.dz', '0550123456', adminHash]
    );

    await conn.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, wilaya_code, commune, address)
       VALUES (?, ?, ?, ?, 'customer', '16', 'Bab Ezzouar', 'Cité 05 Juillet, Bt B')
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
      ['Amina Benali', 'amina@example.dz', '0661987654', clientHash]
    );

    console.log('MySQL database initialized successfully!');
    console.log('Demo Admin: admin@yasminebeaute.dz / Admin123!');
    console.log('Demo Client: amina@example.dz / Client123!');
  } finally {
    await conn.end();
  }
}

initDatabase().catch((err) => {
  console.error('Failed to initialize MySQL database:', err.message);
  process.exit(1);
});
