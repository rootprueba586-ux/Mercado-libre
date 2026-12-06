// API de repuestos contra PostgreSQL (app_test). Requiere: docker compose up -d
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // En CI no hay .env.
}

const pool = createPool(process.env.TEST_DATABASE_URL!);
const app = createApp({ pool });

const sample = {
  title: 'Pastillas de freno delanteras',
  brand: 'ACDelco',
  category: 'Frenos',
  sku: 'LDF-0043',
  price: 40,
  imageUrl: '',
  viscosity: '',
  base: '',
  externalId: null,
};

beforeEach(async () => {
  await pool.query('TRUNCATE part_tags, search_terms, parts RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});

describe('API /api/parts', () => {
  it('crea un repuesto y lo lista', async () => {
    const created = await request(app).post('/api/parts').send(sample);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ id: 1, title: sample.title, brand: 'ACDelco', category: 'Frenos' });

    const list = await request(app).get('/api/parts');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it('devuelve un repuesto por id', async () => {
    await request(app).post('/api/parts').send(sample);
    const res = await request(app).get('/api/parts/1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, sku: sample.sku });
  });

  it('responde 404 si el id no existe', async () => {
    expect((await request(app).get('/api/parts/999')).status).toBe(404);
    expect((await request(app).put('/api/parts/999').send(sample)).status).toBe(404);
    expect((await request(app).delete('/api/parts/999')).status).toBe(404);
  });

  it('rechaza categoría inválida con 400', async () => {
    const res = await request(app).post('/api/parts').send({ ...sample, category: 'brakes' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos no válidos');
  });

  it('rechaza precio negativo con 400', async () => {
    const res = await request(app).post('/api/parts').send({ ...sample, price: -1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos no válidos');
  });

  it('no ejecuta SQL inyectado en el título', async () => {
    const malicious = "x'); DROP TABLE parts; --";
    const res = await request(app).post('/api/parts').send({ ...sample, title: malicious });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe(malicious);
    expect((await request(app).get('/api/parts')).body).toHaveLength(1);
  });

  it('edita y elimina un repuesto', async () => {
    await request(app).post('/api/parts').send(sample);
    const updated = await request(app)
      .put('/api/parts/1')
      .send({ ...sample, title: 'Pastillas cerámicas', price: 55 });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ title: 'Pastillas cerámicas', price: 55 });

    expect((await request(app).delete('/api/parts/1')).status).toBe(204);
    expect((await request(app).get('/api/parts/1')).status).toBe(404);
  });
});
