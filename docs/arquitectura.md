# Arquitectura · Screaming architecture

Este proyecto usa **screaming architecture** (arquitectura que grita): al abrir `src/` se entiende
**de qué trata el producto**, no con qué tecnología está hecho. Cada carpeta de primer nivel es una
**funcionalidad del negocio**, y cada funcionalidad contiene todo lo suyo: modelo, SQL, API y pantalla.

> El término viene de Robert C. Martin: así como el plano de una casa "grita" *cocina*, *dormitorio*,
> *baño*, la estructura de un sistema debe gritar *ventas*, *inventario*, *clientes*, no
> *controllers*, *models*, *services*.

## Estructura

Locxides / Loxcides es un marketplace de repuestos. Al abrir `src/` se ven el catálogo y la búsqueda:

```
src/
├── parts/                  ← catálogo de repuestos (CRUD)
│   ├── part.model.ts       tipos + validación Zod (API y frontend)
│   ├── part.repository.ts  SQL escrito a mano y parametrizado
│   ├── part.routes.ts      GET/POST/PUT/DELETE /api/parts
│   ├── part.api.ts         llamadas del frontend a esos endpoints
│   └── part.view.ts        ficha / detalle en el DOM
├── search/                 ← búsqueda por texto y filtros combinados
│   ├── search.model.ts     consulta Zod (q, marca, categoría, precio)
│   ├── search.repository.ts SQL de filtros (+ índice invertido cuando esté cableado)
│   ├── search.routes.ts    GET /api/search
│   ├── search.api.ts       cliente HTTP de la búsqueda
│   └── search.view.ts      listado, filtros y paginación
├── shared/                 ← lo técnico y reutilizable, sin reglas de ningún negocio
│   ├── config.ts  db.ts  logger.ts  http-client.ts  operation-log.ts
│   ├── structures/         estructuras de datos (E3): pila, lista, cola, tabla hash
│   └── algorithms/         algoritmos (E4): ordenamiento, búsqueda, benchmark
└── app/                    ← arranque: conecta las funcionalidades
    ├── server.ts           arranca la API y maneja las señales (SIGINT, SIGTERM)
    ├── create-app.ts       monta /api/parts y /api/search
    └── web/                index.html, main.ts (arranca search.view), styles.css
```

La funcionalidad de ejemplo `src/tasks` de la plantilla ya no forma parte del producto.

## Contrato de tipos (H2.4)

Cada funcionalidad declara su contrato en `*.model.ts` (Zod + tipos TypeScript). La API valida
la entrada con ese esquema y el frontend importa los mismos tipos: una sola fuente de verdad.
`npm run typecheck` (`tsc` en modo `strict`) debe pasar sin errores y sin `any`.

## Reglas

| Regla | Por qué |
| --- | --- |
| Una carpeta por funcionalidad, con nombre del negocio en inglés y en plural (`parts`, `search`) | La estructura cuenta qué hace el producto |
| Cada funcionalidad tiene su `*.model.ts` | Sus tipos son el contrato entre API, base de datos y pantalla |
| Prohibidas en `src/` las carpetas por capa técnica: `controllers`, `models`, `services`, `routes`, `views`, `utils`, `lib`, `server`, `web`… | Repartirían una funcionalidad en cinco lugares |
| `shared/` no importa nada de ninguna funcionalidad | Lo compartido no puede depender del negocio |
| Las funcionalidades no importan nada de `app/` | `app/` conecta las funcionalidades, no al revés |
| Una funcionalidad puede usar otra solo a través de su `*.model.ts` o su repositorio | Así el acoplamiento se ve y se controla |
| Las migraciones viven en `db/migrations/` | PostgreSQL necesita un único orden de migraciones |

`tests/unit/architecture.test.ts` comprueba estas reglas en cada `npm test` y en la CI. Si alguien crea
`src/controllers/`, la CI queda en rojo.

## Cómo agregar una funcionalidad nueva

1. Crea la carpeta: por ejemplo `src/reports/`.
2. `report.model.ts`: tipos y esquema Zod.
3. Migración `db/migrations/00N_….sql` con sus tablas.
4. `report.repository.ts`: el SQL.
5. `report.routes.ts`: los endpoints. Móntalos en `src/app/create-app.ts`.
6. `report.api.ts` y `report.view.ts`: la pantalla. Arráncala en `src/app/web/main.ts`.
7. Pruebas en `tests/integration/….api.test.ts`.

## Diagrama

```mermaid
flowchart LR
  U[Navegador] -->|HTTP| W[app/web<br/>main.ts]
  W --> V[parts y search<br/>*.view.ts *.api.ts]
  V -->|fetch /api| R[*.routes.ts]
  R --> P[*.repository.ts]
  P -->|SQL parametrizado| D[(PostgreSQL)]
  R -. usa .-> S[shared/<br/>structures · algorithms · logger]
```

## Build de producción (Vite)

`npm run build` empaqueta el frontend con Vite: junta los módulos de `src/app/web` y de las
funcionalidades que el navegador importa, minifica el JS/CSS y deja el resultado en `dist/web`.
En producción el mismo proceso Express (`src/app/server.ts`) sirve esa carpeta estática; ya no se
sirve el TypeScript fuente. La CI ejecuta ese build en cada push y cada Pull Request.
