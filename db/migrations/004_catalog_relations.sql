-- Migración 004 · Relaciones del catálogo (H10.1 / H10.2).
-- Normaliza marcas y categorías, agrega etiquetas con relación muchos a muchos
-- y un CHECK de precio. No editar 001, 002 ni 003.

CREATE TABLE brands (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text    NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 80)
);

CREATE TABLE categories (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text    NOT NULL UNIQUE CHECK (
    name IN (
      'Lubricantes',
      'Filtros',
      'Refrigerante',
      'Frenos',
      'Aditivos',
      'Motor',
      'Encendido',
      'Eléctrico',
      'Herramientas'
    )
  )
);

CREATE TABLE tags (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text    NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 80)
);

CREATE TABLE part_tags (
  part_id  integer NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
  tag_id   integer NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (part_id, tag_id)
);

ALTER TABLE parts
  ADD COLUMN IF NOT EXISTS brand_id integer REFERENCES brands(id),
  ADD COLUMN IF NOT EXISTS category_id integer REFERENCES categories(id);

ALTER TABLE parts
  DROP CONSTRAINT IF EXISTS parts_price_nonnegative;

ALTER TABLE parts
  ADD CONSTRAINT parts_price_nonnegative CHECK (price IS NULL OR price >= 0);

CREATE INDEX IF NOT EXISTS idx_parts_brand_id ON parts (brand_id);
CREATE INDEX IF NOT EXISTS idx_parts_category_id ON parts (category_id);
CREATE INDEX IF NOT EXISTS idx_part_tags_tag_id ON part_tags (tag_id);
