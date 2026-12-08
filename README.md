# Campoverde Vivero

Tienda web de Campoverde Vivero.

Angular 22 (standalone y Signals), Tailwind CSS 4, Vitest, ESLint con `eslint-plugin-boundaries` y Prettier.

## Puesta en marcha

Requiere Node 24.

```bash
npm ci
npm start
```

## Estructura

```
src/app/
├── core/       # Singletons: config, guards, interceptors, servicios y layout
├── shared/     # Genérico sin lógica de negocio: ui/, pipes/, directives/, utils/
└── features/
    └── <feature>/
        ├── data-access/        # <feature>.api.ts, <feature>.store.ts, <feature>.models.ts
        ├── ui/                 # Presentacionales: solo input()/output()
        ├── pages/              # Inyectan el store y orquestan la vista
        ├── <feature>.routes.ts # Carga diferida con loadChildren
        └── index.ts            # API pública de la feature
```

`features/catalog` es la referencia a imitar.

## Reglas de dependencia

- `features/` importa de `shared/` y `core/`.
- `shared/` y `core/` no importan de `features/`.
- Una feature no importa archivos internos de otra: solo su `index.ts`.

## Comandos

| Comando         | Descripción                        |
| :-------------- | :--------------------------------- |
| `npm start`     | Servidor en http://localhost:4200  |
| `npm run build` | Build de producción                |
| `npm run lint`  | ESLint                             |
| `npm test`      | Pruebas con Vitest                 |

En desarrollo el catálogo usa datos de ejemplo (`enableMockData` en `src/environments`).
