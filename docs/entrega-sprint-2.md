# Entrega · Sprint 2

**Proyecto:** Mercado Libre · marketplace de repuestos (catálogo n.º 3)  
**Alumno:** Sebastian Arteaga · CI 28.307.667  
**Fecha:** 6 dic 2026

## Qué entregar aquí

| Ítem | Enlace |
| --- | --- |
| Repositorio | https://github.com/rootprueba586-ux/Mercado-libre |
| Release **v0.2.0** | Tag: https://github.com/rootprueba586-ux/Mercado-libre/tree/v0.2.0 — publicar el Release en GitHub con la cuenta Classroom (el tag ya está en el remoto) |
| Video 2 min (API + tablas) | _(grabar y pegar el enlace aquí)_ |

## Cómo arrancar lo que muestra el video

```bash
docker compose up -d
npm install
cp .env.example .env   # en Windows: Copy-Item .env.example .env
npm run migrate
npm run seed
npm run dev
```

- API: **http://localhost:3000** — prueba `GET /api/parts`, `POST /api/parts`, etc.
- Web: **http://localhost:5173**
- En PostgreSQL: tablas `brands`, `categories`, `parts`, `tags`, `part_tags`, `search_terms` y `SELECT count(*) FROM parts;` → 10000.

## Qué incluye este release

- Modelo entidad-relación documentado en `docs/PRD.md` (6 tablas + muchos a muchos `part_tags`)
- Screaming architecture: `src/parts` y `src/search`; `src/tasks` retirado; `docs/arquitectura.md` actualizado
- Migración `004_catalog_relations.sql` (PK, FK, NOT NULL, UNIQUE, CHECK)
- Seed reproducible de 10.000 `parts`
- CRUD de `/api/parts` con pruebas de integración ampliadas
- Tipos en `*.model.ts` y `npm run typecheck` en verde
- DEBUG solo fuera de producción; build Vite con artefacto `dist/` en la CI

## Guion sugerido del video (2 min)

1. Arrancar con los comandos de arriba.
2. Mostrar `GET /api/parts` (o crear/borrar un repuesto).
3. En la base: listar tablas y el conteo de 10.000 filas.
4. (Opcional) Abrir la web y filtrar el catálogo.

## Nota Classroom

La entrega oficial es el repo de Classroom: **https://github.com/rootprueba586-ux/Mercado-libre** (cuenta `rootprueba586-ux`). Abre los Pull Requests y el release con esa cuenta: la sesión `sebasartelugo` solo tiene lectura en ese repo.
