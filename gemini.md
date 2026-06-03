# OceanicLab Creator

Plataforma web para generación de contenido mediante IA. SPA frontend + BFF asíncrono en GCP.

## Arquitectura

Principios: respuesta asíncrona, seguridad por capas, transacciones atómicas de créditos.

---

## Stack Tecnológico

### Frontend

- **Framework**: React 18+ con Vite
- **Estado**: Redux Toolkit
- **Estilos**: Tailwind CSS
- **Hosting**: Firebase Hosting

### Backend (Monorepo - pnpm workspaces)

- **Runtime**: Node.js + TypeScript
- **Framework**: Express
- **Servicios**: Cloud Run (api-service, worker-service)
- **Base de datos**: Supabase (PostgreSQL)
- **Autenticación**: Supabase Auth (JWT)
- **Cola**: Google Cloud Tasks
- **Storage**: Google Cloud Storage

---

## Estructura del Proyecto

```
backend/ (monorepo)
├── shared/              # Código compartido
├── api-service/         # API principal
├── worker-service/      # Procesamiento asíncrono
└── supabase/            # Migraciones DB

oceanic-front/           # Frontend usuarios
```

---

## Convenciones de Código

### Backend (TypeScript/Node.js)

- **Async/await**: Obligatorio (no callbacks)
- **Manejo de errores**: Clases de error personalizadas
- **Naming**:
  - Archivos: `camelCase.ts`
  - Servicios: `*.service.ts`
  - Controladores: `*.controller.ts`
- **Imports**: Usar paths absolutos con alias `@shared/`

### Frontend (React/TypeScript)

- **Componentes**: Funcionales con Hooks
- **Naming**:
  - Componentes: `PascalCase.tsx`
  - Hooks: `use*.ts`
  - Utils: `camelCase.ts`
- **Props**: Siempre tipadas con interfaces
- **Estado global**: Redux Toolkit slices

### Base de Datos

- **Migraciones**: Solo en `supabase/migrations/`
- **Naming**:
  - Tablas: `snake_case` (plural)
  - Columnas: `snake_case`
  - Foreign keys: `{tabla}_id`

---

## Flujo de Generación

1. **Frontend** → Petición con JWT
2. **api-service** → Valida, debita créditos, encola tarea → Responde `taskId`
3. **Frontend** → Polling del estado
4. **worker-service** → Procesa, llama IA, finaliza tarea
5. **Frontend** → Recibe resultado (polling o Realtime)

---

## Seguridad

- **Autenticación**: JWT en header `Authorization: Bearer <token>`
- **Webhooks**: Validación de secretos (Paddle, Mercado Pago)
- **Transacciones**: Créditos debitados atómicamente antes de encolar
- **CORS**: Configurado en api-service

---

## Configuración Dinámica

- **Modelos de IA**: Gestionados en tabla `ai_models`
- **Costos**: Campo `cost_credits` en DB (no hardcoded)
- **Parámetros UI**: Cargados dinámicamente desde DB

---

## Servicios Externos

- **IA**: Google AI / Vertex AI
- **Pagos**: Paddle, Mercado Pago
- **Notificaciones**: Supabase Realtime

---

## Deployment
