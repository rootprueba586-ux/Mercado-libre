// Datos de prueba (H10.3). Ejecuta: npm run seed
// Fuente: db/data/products.json (catálogo Aceite) + filas sintéticas hasta 10.000.
// Dos ejecuciones dejan los mismos ids (sin Math.random).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { PartCategory } from '../src/parts/part.model.ts';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL. Copia .env.example a .env.');
  process.exit(1);
}

type AceiteProduct = {
  id: string;
  name: string;
  brand: string;
  category: string;
  sku: string;
  price: number | null;
  image: string;
  searchTags?: string[];
};

const TOTAL_PARTS = 10_000;

const CATEGORY_NAMES = [
  'Lubricantes',
  'Filtros',
  'Refrigerante',
  'Frenos',
  'Aditivos',
  'Motor',
  'Encendido',
  'Eléctrico',
  'Herramientas',
] as const;

const FIXED_TAGS = [
  'aceite',
  'filtro',
  'frenos',
  'sintetico',
  'mineral',
  'oem',
  'repuesto',
  'motor',
  'premium',
  'kit',
] as const;

function gradoDe(texto: string): string {
  const match = String(texto).match(/(?:^|[^\d])(\d{1,2})\s*w[\s\u2010\u2011\u2013\u2014-]?(\d{2})\b/i);
  if (match) return `${match[1]}W-${match[2]}`;
  if (/\batf\b/i.test(texto) || /\bdexron\b/i.test(texto)) return 'ATF';
  return '';
}

function baseDe(texto: string): string {
  const actual = String(texto);
  if (/semi[\s-]*sint|technosynthese|synthetic blend|mezcla sint|\bblend\b/i.test(actual)) {
    return 'Semi sintético';
  }
  if (/full[\s-]*sint|100\s*%\s*sint|totalmente sint/i.test(actual)) return 'Full sintético';
  if (/\bsemi\b/i.test(actual) && /sint/i.test(actual)) return 'Semi sintético';
  if (/sint[eé]tic/i.test(actual)) return 'Sintético';
  if (/mineral|conventional|convencional/i.test(actual)) return 'Mineral';
  return '';
}

function baseDeEtiquetas(etiquetas: string[]): string {
  const set = new Set(etiquetas.map((e) => e.toLowerCase()));
  if (set.has('semi') && (set.has('sintetico') || set.has('sintetica'))) return 'Semi sintético';
  if ((set.has('full') || set.has('100')) && set.has('sintetico')) return 'Full sintético';
  if (set.has('mineral')) return 'Mineral';
  if (set.has('sintetico') || set.has('sintetica')) return 'Sintético';
  return '';
}

function fichaDe(producto: AceiteProduct): { viscosity: string; base: string } {
  const tags = producto.searchTags ?? [];
  const gradoEtiqueta = tags.map((t) => gradoDe(t)).find(Boolean) ?? '';
  const viscosity = gradoDe(producto.name) || gradoDe(producto.sku) || gradoEtiqueta;
  const base = baseDe(producto.name) || baseDeEtiquetas(tags);
  return { viscosity, base };
}

const productsPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'data/products.json');
const catalog = JSON.parse(readFileSync(productsPath, 'utf8')) as AceiteProduct[];

for (const product of catalog) {
  PartCategory.parse(product.category);
}

const brandNames = [...new Set(catalog.map((p) => p.brand))].sort((a, b) => a.localeCompare(b));

const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  await client.query('BEGIN');
  await client.query(
    `TRUNCATE part_tags, tags, search_terms, parts, categories, brands RESTART IDENTITY CASCADE`,
  );

  for (const name of CATEGORY_NAMES) {
    await client.query(`INSERT INTO categories (name) VALUES ($1)`, [name]);
  }

  for (const name of brandNames) {
    await client.query(`INSERT INTO brands (name) VALUES ($1)`, [name]);
  }

  for (const name of FIXED_TAGS) {
    await client.query(`INSERT INTO tags (name) VALUES ($1)`, [name]);
  }

  const { rows: categoryRows } = await client.query<{ id: number; name: string }>(
    `SELECT id, name FROM categories`,
  );
  const categoryIdByName = new Map(categoryRows.map((row) => [row.name, row.id]));

  const { rows: brandRows } = await client.query<{ id: number; name: string }>(
    `SELECT id, name FROM brands`,
  );
  const brandIdByName = new Map(brandRows.map((row) => [row.name, row.id]));

  const insertedIds: number[] = [];
  for (const product of catalog) {
    const ficha = fichaDe(product);
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO parts (
         title, brand, category, sku, price, image_url, viscosity, base, external_id,
         brand_id, category_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id`,
      [
        product.name,
        product.brand,
        product.category,
        product.sku ?? '',
        product.price,
        product.image ?? '',
        ficha.viscosity,
        ficha.base,
        product.id,
        brandIdByName.get(product.brand) ?? null,
        categoryIdByName.get(product.category) ?? null,
      ],
    );
    insertedIds.push(rows[0]!.id);
  }

  const remaining = TOTAL_PARTS - catalog.length;
  if (remaining > 0) {
    await client.query(
      `INSERT INTO parts (
         title, brand, category, sku, price, image_url, viscosity, base, external_id,
         brand_id, category_id
       )
       SELECT
         'Repuesto de prueba ' || n,
         b.name,
         c.name,
         'SEED-' || lpad(n::text, 5, '0'),
         (n % 500) + 1,
         '',
         CASE WHEN n % 5 = 0 THEN '5W-30' ELSE '' END,
         CASE WHEN n % 7 = 0 THEN 'Sintético' ELSE '' END,
         'seed-' || lpad(n::text, 5, '0'),
         b.id,
         c.id
       FROM generate_series(1, $1::int) AS n
       JOIN brands b
         ON b.id = ((n - 1) % (SELECT count(*)::int FROM brands)) + 1
       JOIN categories c
         ON c.id = ((n - 1) % (SELECT count(*)::int FROM categories)) + 1`,
      [remaining],
    );
  }

  // Etiquetas: cada repuesto se enlaza a 2 tags fijos según su id (reproducible).
  await client.query(
    `INSERT INTO part_tags (part_id, tag_id)
     SELECT p.id, t.id
     FROM parts p
     JOIN tags t ON t.id = ((p.id - 1) % (SELECT count(*)::int FROM tags)) + 1
     ON CONFLICT DO NOTHING`,
  );
  await client.query(
    `INSERT INTO part_tags (part_id, tag_id)
     SELECT p.id, t.id
     FROM parts p
     JOIN tags t ON t.id = ((p.id) % (SELECT count(*)::int FROM tags)) + 1
     ON CONFLICT DO NOTHING`,
  );

  // Términos de búsqueda solo del catálogo real (los 3 primeros, demo).
  for (let i = 0; i < Math.min(3, catalog.length); i += 1) {
    const product = catalog[i]!;
    const partId = insertedIds[i]!;
    const terms = [
      { term: product.brand.toLowerCase(), field: 'brand' },
      { term: product.category.toLowerCase(), field: 'category' },
      { term: product.sku.toLowerCase(), field: 'sku' },
      ...(product.searchTags ?? []).slice(0, 6).map((term) => ({
        term: term.toLowerCase(),
        field: 'tag' as const,
      })),
    ];
    for (const item of terms) {
      await client.query(
        `INSERT INTO search_terms (term, part_id, field) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [item.term, partId, item.field],
      );
    }
  }

  await client.query('COMMIT');

  const { rows: countRows } = await client.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM parts`,
  );
  const byCategory = catalog.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] ?? 0) + 1;
    return acc;
  }, {});

  console.log(
    `Listo: ${countRows[0]!.count} parts (${catalog.length} Aceite + sintéticos), ${brandNames.length} marcas, ${CATEGORY_NAMES.length} categorías, ${FIXED_TAGS.length} tags.`,
  );
  console.log('Catálogo real por categoría:', byCategory);
} catch (error) {
  await client.query('ROLLBACK');
  console.error('No se pudieron cargar los datos:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
