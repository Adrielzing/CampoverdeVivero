# Campoverde Vivero

Tienda de Campoverde Vivero.

| Carpeta     | Tecnología                                   |
| :---------- | :------------------------------------------- |
| `frontend/` | Angular 22, Tailwind CSS 4, Vitest           |
| `backend/`  | .NET 10 (Clean Architecture), PostgreSQL, MongoDB |

## Frontend

```bash
cd frontend
npm ci
npm start
```

## Backend

Capas: `Api` → `Application` y `Infrastructure`; `Infrastructure` → `Application` y `Domain`; `Application` → `Domain`.

```bash
cd backend
dotnet user-secrets set JwtSettings:SecretKey "$(openssl rand -base64 48)" --project Campoverde.Api
dotnet run --project Campoverde.Api   # http://localhost:5252/scalar/v1
dotnet test Campoverde.slnx
```

Con Docker: copia `.env.example` como `.env`, completa los valores y ejecuta `docker compose up --build`.
