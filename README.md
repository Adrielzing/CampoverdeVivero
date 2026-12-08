# Campoverde Vivero

Tienda web de Campoverde Vivero.

Angular 22 (standalone y Signals), Tailwind CSS 4, Vitest, ESLint con `eslint-plugin-boundaries` y Prettier.

## Puesta en marcha

Requiere Node 24.

```bash
npm ci
npm start
```

Necesita el backend en `http://localhost:5252`.

| Quién    | Rutas                                                                                       |
| :------- | :------------------------------------------------------------------------------------------ |
| Cliente  | `/catalog`, `/catalog/:slug`, `/cart`, `/mis-pedidos`, `/pedido/:clave`                     |
| Personal | `/login` y `/admin`: pedidos, venta en el local, plantas, categorías, usuarios y tienda     |

El número de WhatsApp, la dirección y el horario se configuran en `/admin/settings`. El carrito y
«Mis pedidos» se guardan en el navegador del cliente. En producción el servidor web debe reenviar
`/api` y `/files` al backend.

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

## Identidad de marca

Sale de la landing de Vivero Campoverde. La guía del logo está en [`docs/marca.md`](docs/marca.md).

| Qué           | Dónde                          | Cómo se usa                                       |
| :------------ | :----------------------------- | :------------------------------------------------ |
| Colores       | `src/styles/tokens/`           | `bg-primary`, `text-text-muted`, `border-border`  |
| Tipografías   | Fraunces y Manrope (locales)   | `font-serif`, `font-sans`                         |
| Logo          | `@shared/ui/logo`              | `<app-logo class="h-12" variant="inverse" />`     |
| Ilustraciones | `@shared/ui/iso-illustration`  | `<app-iso-illustration name="tienda" />`          |
| Botón         | `@shared/ui/button`            | `variant`: `primary`, `outline` o `light`         |
| Logos en SVG  | `public/assets/brand/`         | `assets/brand/campoverde-horizontal.svg`          |
| Fotos         | `public/assets/images/photos/` | `assets/images/photos/<archivo>.webp`             |
| Clientes      | `public/assets/images/clients/`| `assets/images/clients/<archivo>.png`             |

En los componentes se usan los tokens semánticos, no colores sueltos ni la paleta base.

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
