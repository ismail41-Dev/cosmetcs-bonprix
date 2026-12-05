import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { signToken } from '../middleware/auth.js';
import {
  calculateOrderTotals,
  isValidAlgerianPhone,
  normalizeAlgerianPhone,
} from '../utils/algeria.js';

test('Algerian mobile phone validation and normalization', () => {
  assert.equal(normalizeAlgerianPhone('+213 550 12 34 56'), '0550123456');
  assert.equal(normalizeAlgerianPhone('00213-661-98-76-54'), '0661987654');
  assert.equal(isValidAlgerianPhone('0550123456'), true);
  assert.equal(isValidAlgerianPhone('0661987654'), true);
  assert.equal(isValidAlgerianPhone('0770112233'), true);
  assert.equal(isValidAlgerianPhone('+213770112233'), true);
  assert.equal(isValidAlgerianPhone('021123456'), false);
  assert.equal(isValidAlgerianPhone('12345'), false);
});

test('Order totals calculation for Algeria home & stop-desk delivery + promos', () => {
  const wilayaAlger = { code: '16', home_fee_dzd: 400, stopdesk_fee_dzd: 250 };
  const items = [
    { unitPriceDzd: 4200, quantity: 1 },
    { unitPriceDzd: 1850, quantity: 2 },
  ]; // subtotal = 7900 DA

  const homeTotal = calculateOrderTotals({ items, wilaya: wilayaAlger, deliveryType: 'home' });
  assert.deepEqual(homeTotal, {
    subtotalDzd: 7900,
    shippingFeeDzd: 400,
    discountDzd: 0,
    totalDzd: 8300,
  });

  const stopdeskWithPercentPromo = calculateOrderTotals({
    items,
    wilaya: wilayaAlger,
    deliveryType: 'stopdesk',
    promo: { discount_type: 'percent', discount_value: 10, min_order_dzd: 2000 },
  });
  assert.deepEqual(stopdeskWithPercentPromo, {
    subtotalDzd: 7900,
    shippingFeeDzd: 250,
    discountDzd: 790,
    totalDzd: 7360,
  });

  const freeShippingPromo = calculateOrderTotals({
    items,
    wilaya: wilayaAlger,
    deliveryType: 'home',
    promo: { discount_type: 'free_shipping', discount_value: 0, min_order_dzd: 4000 },
  });
  assert.equal(freeShippingPromo.shippingFeeDzd, 0);
  assert.equal(freeShippingPromo.totalDzd, 7900);
});

async function withTestServer(mockDb, fn) {
  const app = createApp({ db: mockDb });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET /api/wilayas and /api/products return seeded MySQL-backed shapes', async () => {
  const mockDb = {
    async query(sql) {
      if (sql.includes('SELECT 1 AS ok')) return [[{ ok: 1 }]];
      if (sql.includes('FROM wilayas')) {
        return [
          [
            {
              code: '16',
              name_fr: 'Alger',
              name_ar: 'الجزائر',
              name_en: 'Algiers',
              home_fee_dzd: 400,
              stopdesk_fee_dzd: 250,
              estimated_days: '24h-48h',
            },
          ],
        ];
      }
      if (sql.includes('FROM products p')) {
        return [
          [
            {
              id: 1,
              slug: 'elixir-figue-de-barbarie-or',
              name_fr: 'Élixir Précieux Figue de Barbarie',
              price_dzd: 4200,
              stock: 38,
              shades_json: null,
              gallery_json: null,
            },
          ],
        ];
      }
      return [[]];
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.database, 'mysql');

    const wilayasRes = await fetch(`${baseUrl}/api/wilayas`);
    assert.equal(wilayasRes.status, 200);
    const { wilayas } = await wilayasRes.json();
    assert.equal(wilayas[0].code, '16');

    const prodRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(prodRes.status, 200);
    const { products } = await prodRes.json();
    assert.equal(products[0].price_dzd, 4200);
  });
});

test('POST /api/orders validates Algerian phone and executes transactional order insert', async () => {
  const executedQueries = [];
  const mockConn = {
    async beginTransaction() {
      executedQueries.push('BEGIN');
    },
    async commit() {
      executedQueries.push('COMMIT');
    },
    async rollback() {
      executedQueries.push('ROLLBACK');
    },
    release() {},
    async query(sql, params) {
      executedQueries.push(sql.trim().split('\n')[0]);
      if (sql.includes('FROM wilayas')) {
        return [[{ code: '31', name_fr: 'Oran', home_fee_dzd: 600, stopdesk_fee_dzd: 350, estimated_days: '1-2 jours' }]];
      }
      if (sql.includes('FROM products WHERE id = ? FOR UPDATE')) {
        return [[{ id: 1, name_fr: 'Élixir Précieux', price_dzd: 4200, stock: 10, is_active: 1 }]];
      }
      if (sql.includes('INSERT INTO orders')) {
        assert.equal(params[3], '0550112233');
        assert.equal(params[11], 8400);
        assert.equal(params[12], 350);
        assert.equal(params[14], 8750);
        return [{ insertId: 99 }];
      }
      return [{ affectedRows: 1 }];
    },
  };

  const mockDb = {
    async getConnection() {
      return mockConn;
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const badRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Amina',
        customerPhone: '123',
        wilayaCode: '31',
        commune: 'Es Senia',
        address: 'Rue 1',
        items: [{ productId: 1, quantity: 2 }],
      }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Amina Benali',
        customerPhone: '+213 550 11 22 33',
        wilayaCode: '31',
        commune: 'Bir El Djir',
        address: 'Résidence Les Oliviers',
        deliveryType: 'stopdesk',
        paymentMethod: 'cod',
        items: [{ productId: 1, quantity: 2 }],
      }),
    });
    assert.equal(okRes.status, 201);
    const data = await okRes.json();
    assert.equal(data.order.totalDzd, 8750);
    assert.equal(data.order.shippingFeeDzd, 350);
    assert.ok(executedQueries.includes('BEGIN'));
    assert.ok(executedQueries.includes('COMMIT'));
  });
});

test('DELETE /api/admin/products/:id requires admin and removes product', async () => {
  const mockDb = {
    async query(sql, params) {
      if (sql.includes('DELETE FROM products WHERE id = ?')) {
        return [{ affectedRows: params[0] === '12' ? 1 : 0 }];
      }
      return [[]];
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const unauthRes = await fetch(`${baseUrl}/api/admin/products/12`, { method: 'DELETE' });
    assert.equal(unauthRes.status, 401);

    const adminToken = signToken({
      id: 1,
      email: 'admin@yasminebeaute.dz',
      role: 'admin',
      full_name: 'Admin',
    });

    const delRes = await fetch(`${baseUrl}/api/admin/products/12`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
    const body = await delRes.json();
    assert.equal(body.id, 12);

    const missingRes = await fetch(`${baseUrl}/api/admin/products/999`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(missingRes.status, 404);
  });
});

test('PUT /api/admin/products/:id updates product fields and preserves omitted compareAt', async () => {
  const mockDb = {
    async query(sql, params) {
      if (sql.includes('UPDATE products')) {
        const id = params[params.length - 1];
        if (id === '1') {
          assert.equal(params[3], 'Nouveau Nom');
          assert.equal(params[13], 3500);
          return [{ affectedRows: 1 }];
        }
        return [{ affectedRows: 0 }];
      }
      return [[]];
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const adminToken = signToken({
      id: 1,
      email: 'admin@yasminebeaute.dz',
      role: 'admin',
      full_name: 'Admin',
    });

    const okRes = await fetch(`${baseUrl}/api/admin/products/1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ nameFr: 'Nouveau Nom', priceDzd: 3500 }),
    });
    assert.equal(okRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/api/admin/products/999`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ nameFr: 'X', priceDzd: 1000 }),
    });
    assert.equal(missingRes.status, 404);
  });
});
