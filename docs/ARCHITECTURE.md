# Arquitectura de OceanicLab

Plataforma web para generación de contenido mediante IA, construida sobre una arquitectura desacoplada con un frontend SPA y un backend asíncrono en GCP.

## Principios de Diseño

- **Respuesta Asíncrona**: Las tareas pesadas (generación de IA) se procesan en segundo plano para no bloquear la interfaz de usuario.
- **Seguridad por Capas**: La lógica de negocio y el acceso a servicios están protegidos en el backend, no expuestos en el cliente.
- **Atomicidad**: Las operaciones críticas, como el débito de créditos, deben ser atómicas para garantizar la consistencia de los datos.

---

## Stack Tecnológico

### Frontend (`oceanic-front`)
- **Framework**: React 18+ con Vite
- **Estado**: Redux Toolkit
- **Estilos**: Tailwind CSS
- **Hosting**: Firebase Hosting

### Backend (Monorepo `backend/`)
- **Runtime**: Node.js + TypeScript
- **Framework**: Express
- **Servicios**: Google Cloud Run (`api-service`, `worker-service`)
- **Base de datos**: Supabase (PostgreSQL)
- **Autenticación**: Supabase Auth (JWT)
- **Cola de Tareas**: Google Cloud Tasks
- **Almacenamiento**: Google Cloud Storage

---

## Estructura del Proyecto

```
backend/ (monorepo pnpm)
├── shared/              # Lógica, tipos y utilidades compartidas
├── api-service/         # BFF: API para el cliente, gestión de tareas y créditos
├── worker-service/      # Worker: Procesamiento asíncrono de tareas de la cola
└── supabase/            # Migraciones de base de datos

oceanic-front/           # SPA del cliente
```

---

## Flujo de Creación de Tareas

1.  **Frontend (`useGeneration.ts`)**: El usuario inicia una generación. El hook `useGeneration` determina, basado en la `family` del modelo, qué endpoint del `api-service` llamar a través de un `MUTATION_MAP`. Para modelos complejos (ej. Imagen 3), construye un `provider_payload` detallado.

2.  **API Service (`taskCreator.js`)**: Recibe la petición en una ruta específica (ej. `/api/generation/imagen`).
    - Asigna un `task_type` estático (ej. `'IMAGEN'`).
    - **Calcula el costo de la operación (ver sección de Seguridad).**
    - Llama a `handleTaskCreation` para registrar la tarea en la DB con estado `PENDING` y la encola en Google Cloud Tasks.
    - Responde inmediatamente al frontend con un `taskId`.

3.  **Worker Service (`taskRouter.ts` y `*Handler.ts`)**:
    - Un worker toma la tarea de la cola.
    - El `taskRouter` principal lee el `task_type` y delega la tarea a un manejador específico (ej. `imagenHandler.ts`).
    - El handler orquesta la llamada al cliente de IA correspondiente.

4.  **Cliente de IA (`vertexClient.ts`)**: Es la capa final que traduce los datos de la tarea al formato exacto que la API externa de IA (Google Vertex AI) espera. Envía la petición y espera el resultado.

5.  **Notificación al Frontend**:
    - **Actual**: El frontend realiza polling HTTP para consultar el estado de la tarea.
    - **Recomendado**: Migrar a **Supabase Realtime Subscriptions** para que el frontend sea notificado en tiempo real cuando el estado de la tarea cambie en la base de datos, eliminando el polling.

---

## Gestión de Modelos: Doble Ruta

El sistema soporta modelos de IA de forma flexible mediante una estrategia de doble ruta, gestionada en el `worker-service`.

-   **Ruta Legacy**: Para modelos simples. El frontend envía parámetros básicos y el `worker-service` (específicamente el `*Client.ts`) es responsable de ensamblar el payload final que la API de IA requiere.
-   **Ruta Moderna (`provider_payload`)**: Para modelos avanzados como Imagen 3. El frontend construye un `provider_payload` que ya tiene la estructura compleja que la API de IA espera. El worker detecta este payload y lo pasa directamente, actuando como un proxy.

Este enfoque permite añadir soporte para nuevas capacidades de modelos complejos sin modificar la lógica del worker.
- **Archivos Clave**: `worker-service/src/tasks/imagenHandler.ts`, `worker-service/src/lib/vertexClient.ts`.

---

## Sistema de Créditos y Seguridad

-   **Autenticación**: Protegida por JWT a través de Supabase Auth. El token se envía en el header `Authorization: Bearer <token>`.
-   **Transacciones Atómicas**: El débito de créditos se debe realizar mediante una función RPC de Supabase (`atomic_debit_credits`) para garantizar la atomicidad de la operación.

### **Vulnerabilidad Crítica de Seguridad**
-   **Problema**: Actualmente, el `api-service` **confía en el costo (`cost`) que el cliente le envía en el cuerpo de la petición**. Un usuario puede manipular esta petición para enviar `cost: 0` y obtener generaciones gratuitas.
-   **Archivo Vulnerable**: `api-service/src/lib/taskCreator.ts`.
-   **Solución Requerida**: El `api-service` **debe ser la única autoridad para calcular el costo**. Debe ignorar cualquier valor de `cost` enviado por el cliente y calcularlo en el servidor, consultando los costos del modelo en la base de datos y contando elementos facturables (ej. imágenes extra).

---

## Configuración Dinámica

-   **Modelos de IA**: Se gestionan en la tabla `ai_models` de la base de datos.
-   **Costos**: El costo base de cada modelo se define en la columna `cost` de la tabla `ai_models`.
-   **Recomendación**: Para un costeo más granular, añadir una columna `cost_per_extra_image` a la tabla `ai_models`.

---

## Extensibilidad

La arquitectura modular facilita la adición de nuevos proveedores de IA.

**Pasos para añadir un nuevo proveedor (ej. Stability AI):**
1.  **Frontend**: Añadir una nueva mutación en `apiSlice.ts` y actualizar el `MUTATION_MAP` en `useGeneration.ts`.
2.  **API Service**: Crear una nueva ruta (ej. `/api/generation/stability`) que llame a `handleTaskCreation` con un `task_type` nuevo (ej. `'STABILITY'`).
3.  **Worker Service**:
    - Crear un nuevo cliente de API: `src/lib/stabilityClient.ts`.
    - Crear un nuevo manejador de tareas: `src/tasks/stabilityHandler.ts`.
    - Actualizar el `taskRouter` para que dirija el nuevo `task_type` al nuevo handler.