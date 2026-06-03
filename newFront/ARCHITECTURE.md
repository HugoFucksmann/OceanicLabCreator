# OCEANIC LAB v2 - DOCUMENTACIÓN TÉCNICA MAESTRA

## 1. ARQUITECTURA GENERAL

### Stack Tecnológico
*   **Frontend:** React 18 + Vite + JavaScript
*   **Estilos:** Tailwind CSS
*   **Gestión de Estado:**
    *   *UI State:* Zustand
    *   *Server State:* React Query
    *   *Local Persistence:* Dexie.js (IndexedDB wrapper)
*   **Backend:** Supabase (Auth + Realtime + PostgreSQL)
*   **API:** REST API (`api-service` - Node.js/Express)
*   **Almacenamiento:** Google Cloud Storage (GCS) + IndexedDB (Local Blobs)

### Flujo de Datos
`Frontend` → `API Backend` → `Worker (AI Processing)` → `GCS/Supabase` → `Frontend (Realtime/Polling)` → `Dexie (Update)` → `UI (LiveQuery)`

### Pilares Arquitectónicos
1.  **Auth Directa:** Supabase Auth gestionado desde cliente.
2.  **API Centralizada:** Todo CRUD (Create, Update, Delete) pasa por el backend para validación.
3.  **Local-First & Pessimistic Creation:**
    *   **Pessimistic:** La tarea *debe* confirmarse en el backend antes de guardarse en local.
    *   **Local-First:** La UI lee exclusivamente de IndexedDB (Source of Truth).
4.  **Sincronización Híbrida:** Realtime (WebSockets) como método principal, Polling como fallback automático.
5.  **Blob Priority:** Si existe el archivo binario local, se usa sobre la URL remota.

---

## 2. UBICACIÓN DE ARCHIVOS (CORE LOGIC)

### Services (Lógica de Negocio)
*   `src/services/taskService.js`: Orquestador. Valida parámetros, genera IDs, construye payloads y normaliza datos Backend ↔ Dexie.
*   `src/services/blobService.js`: Gestión completa de blobs locales:
    *   **Descarga dual**: `downloadAndStoreBlob()` - Descarga assets y genera tanto thumbnail como blob completo.
    *   **Generación de thumbnails**: `createThumbnail()` para imágenes, integración con `thumbnailService` para videos.
    *   **Cleanup automático**: `cleanupOldVideoBlobs()` mantiene solo últimos 10 videos, `cleanupOldBlobs()` para gestión general.
    *   **Utilidades**: `needsBlobDownload()`, `getMediaType()`, `createBlobUrl()`.
*   `src/services/thumbnailService.js`: Generación de thumbnails para videos usando Canvas API y FFmpeg como fallback.

### Hooks (React Logic)
*   **Creación & Sincronización:**
    *   `src/hooks/useTaskCreation.js`: Maneja el ciclo completo de creación (Validación → API → Dexie).
    *   `src/hooks/useTaskSync.js`: Coordinador maestro. Activa/Desactiva Realtime y Polling simultáneamente.
    *   `src/hooks/useRealtimeTaskUpdater.js`: Suscripción a `postgres_changes`.
    *   `src/hooks/useTaskPolling.js`: Fallback (intervalo 5s) si falla Websocket.
*   **Assets & Datos:**
    *   `src/hooks/useMediaUrl.js`: Resuelve URL final (Blob ObjectURL vs Signed URL), con lógica especial para modal.
    *   `src/hooks/useLibraryQuery.js`: Query optimizada a Dexie con filtros.
    *   `src/hooks/useBlobAutoDownloader.js`: Descarga automática de assets completados con sistema dual (thumbnail + full). Incluye Health Check cada 30s para detectar y reparar blobs faltantes.
    *   `src/hooks/useSignedUrlRenewal.js`: Renovación de URLs expiradas cada 6h y cleanup integrado.
    *   `src/hooks/useDataSyncer.js`: Sincronización manual on-demand para poblar librería histórica desde backend.

### Builders (Payload Construction)
*   `src/lib/builders/geminiTaskBuilder.js`: Payloads Gemini (Texto/Chat).
*   `src/lib/builders/imageTaskBuilder.js`: Payloads Imagen (Prompt, Aspect Ratio, Safety).
*   `src/lib/builders/videoTaskBuilder.js`: Payloads Veo (Prompt, Resolution, Duration).

### Database & API
*   `src/api/tasks.js`: Cliente HTTP para CRUD de tareas.
*   `src/api/storage.js`: Gestión de Signed URLs.
*   `src/db/index.js`: Definición del esquema Dexie.

---

## 3. MODELO DE DATOS

### TaskItem (Dexie Schema v12)
```javascript
// Definición en db/index.js
// Indices: 'id, created_at, status, projectId, blob_stored_at, blob_full_stored_at, user_id, toolId, [status+is_seen]'

{
  id: string,                    // UUID v4
  status: string,                // 'pending' | 'processing' | 'completed' | 'failed' (SIEMPRE lowercase)
  type: string,                  // 'image' | 'video' | 'text'
  model_id: string,              // ej: 'imagen-3.0-generate-001'
  model_family: string,          // 'gemini' | 'imagen' | 'veo'
  
  // Datos de Generación
  payload: {
    model_id: string,
    parts: [{type, data}],       // type: 'text'|'image', data: string|base64
    parameters: {},              // Ej: aspectRatio, seed
    provider_payload: {}         // Payload específico de Google/Veo
  },

  // Resultados y Assets (Remote)
  asset_url: string,             // Signed URL vigente (GCS)
  thumbnail_url: string,         // Preview Base64 inicial
  results: object,               // JSONB crudo del worker { gcs_path, ... }
  
  // ✅ BLOB STORAGE DUAL SYSTEM (v12)
  file_blob: Blob,               // Miniatura optimizada (~50-100KB)
                                 // - Imágenes: JPEG 400px para cards
                                 // - Videos: Poster/thumbnail para cards
  blob_stored_at: string,        // Timestamp de descarga de thumbnail
  
  file_blob_full: Blob,          // Asset completo en calidad original
                                 // - Imágenes: Blob completo (2-5MB) para modal
                                 // - Videos: Video completo (5-50MB) para modal
                                 // - null: Si fue limpiado o es video antiguo
  blob_full_stored_at: string,   // Timestamp de descarga de blob completo
  
  // Metadatos
  cost: number,
  created_at: string,            // ISO String
  updated_at: string,            // ISO String
  user_id: string,
  projectId: string,             // CamelCase en objeto local
  is_seen: number,               // 0 o 1 (para indexación eficiente)
  toolId: string,                // ID de herramienta específica (workflows)
  storage_path: string,          // Ruta relativa en GCS
  signed_asset_url_expires_at: string // Timestamp expiración URL
}
```

---

## 4. FLUJOS PRINCIPALES

### 4.1. Creación de Tarea (Estrategia Pessimistic)
**Hook:** `useTaskCreation.js`

1.  **Validación (`taskService.validateCreationParams`):**
    *   Usuario autenticado, Prompt presente, Modelo válido.
2.  **Preparación:**
    *   `generateLocalId()`: UUID v4.
    *   `generateThumbnail()`: Placeholder según tipo.
    *   `buildPayload()`: Usa el builder correspondiente (Gemini/Imagen/Veo).
3.  **Backend Call (Pessimistic):** `POST /generation/{family}`
    *   Si falla (ej. sin créditos) → Error UI, **NO** se guarda nada en local.
    *   Si éxito → Retorna objeto tarea creado en DB remota.
4.  **Persistencia Local:** `createLocalTask()`
    *   Guarda en Dexie con status `'pending'`.
5.  **Task Explosion:**
    *   Si el backend retorna múltiples resultados (ej. 4 imágenes):
        *   Actualiza la tarea original con la imagen 1.
        *   Usa `db.tasks.bulkAdd()` para crear las 3 tareas restantes instantáneamente.

### 4.2. Procesamiento (Backend Worker)
1.  Worker recibe tarea de cola.
2.  Procesa según `task_type` (`handleGemini`, `handleImagen`, `handleVeo`).
3.  Guarda output en GCS.
4.  Genera Signed URL inicial.
5.  **Actualización Supabase:**
    *   `status`: 'COMPLETED' (Mayúsculas).
    *   `results`: `{ asset_url, signedUrls, gcs_path, expiresAt }`.
    *   **Nota:** `asset_url` en results es crítico para el frontend.

### 4.3. Sincronización (Frontend)
**Hook Coordinador:** `useTaskSync.js`

**A. Realtime (Preferido)**
*   **Hook:** `useRealtimeTaskUpdater.js`
*   **Optimización:** Solo se suscribe si `hasActiveTasks` (pending/processing) es true.
*   **Evento:** `postgres_changes` (UPDATE).
*   **Acción:**
    1.  Extrae `asset_url` de `results`.
    2.  Normaliza status: `payload.new.status.toLowerCase()`.
    3.  Actualiza Dexie: `db.tasks.update(id, { ... })`.

**B. Polling (Fallback)**
*   **Hook:** `useTaskPolling.js`
*   **Estrategia:** Intervalo de 5s.
*   **Lógica:**
    1.  Consulta IDs de tareas activas locales.
    2.  Pide estado a Supabase `.in('id', activeIds)`.
    3.  Compara `updated_at`. Si remoto > local → Actualiza Dexie.
    4.  Mecanismo de seguridad si WebSockets fallan.

### 4.4. Visualización de Media (Sistema Dual)
**Hook:** `useMediaUrl.js`

**Prioridad de Resolución:**
1.  **Local Blob (file_blob):** 
    *   Cards: Usa thumbnail optimizada.
    *   Modal: Usa blob completo (`file_blob_full`) si existe.
2.  **Remote URL:** Si no hay blob local → `task.asset_url` (URL firmada de GCS).
3.  **Thumbnail URL:** Fallback temporal mientras descarga.

**Componentes de Visualización:**

*   **`MediaCard.jsx`**: Usa `useMediaUrl(item, true)` (preferThumbnail).
    *   Muestra siempre `file_blob` (miniatura) para carga rápida.
    *   Imágenes: ~100KB, Videos: ~50KB.
    
*   **`MediaViewerModal.jsx`**: Usa lógica especial para seleccionar blob:
    *   **Imágenes:** Swapea `file_blob` → `file_blob_full` para mostrar HD.
    *   **Videos con blob:** Swapea `file_blob` → `file_blob_full` para reproducción local.
    *   **Videos sin blob:** Setea `file_blob = null` para forzar fallback a `asset_url` (streaming).

### 4.5. Sincronización Manual (On-Demand)
**Hook:** `useDataSyncer.js`

Además de la sincronización automática (Realtime/Polling), la aplicación cuenta con un mecanismo de sincronización manual para poblar la base de datos local Dexie con datos históricos del backend.

*   **Propósito:** Carga inicial de la librería del usuario o refresco manual bajo demanda.
*   **Flujo:**
    1. El hook `useDataSyncer` es invocado (ej. por un botón de "Sincronizar" o al inicio de la app).
    2. Llama al endpoint de la API para listar tareas (`/api/v1/tasks`, paginado).
    3. Usa `db.tasks.bulkPut()` para insertar o actualizar masivamente los registros en Dexie.
*   **Importancia:** Este flujo es fundamental para la estrategia "Local-First", ya que garantiza que el usuario tenga su librería disponible localmente, no solo las tareas que se encuentran en estado activo.

---

## 5. ARQUITECTURA LOCAL-FIRST (BLOBS & CACHE)

### 5.1. Sistema de Almacenamiento Dual (v12)

**Filosofía:** Balancear rendimiento de UI (cards ligeras) y calidad de visualización (modal HD) manteniendo todo disponible offline.

#### Estrategia de Blobs

**Para Imágenes:**
```
Descarga Original (2-5MB)
  ├─> file_blob (Miniatura 400px JPEG ~100KB) → Para Cards/Grid
  └─> file_blob_full (Original completa) → Para Modal HD
```

**Para Videos:**
```
Descarga Original (5-50MB según duración)
  ├─> file_blob (Thumbnail/Poster 256px ~50KB) → Para Cards/Grid  
  └─> file_blob_full (Video completo) → Para Modal reproducción
       └─> AUTO-CLEANUP: Solo últimos 10 videos (gestión de espacio)
```

#### Archivos Responsables

**`src/services/blobService.js`**
*   **`downloadAndStoreBlob(taskId, url, type, options)`:**
    *   Descarga el asset completo desde `url`.
    *   **Para imágenes:**
        *   Genera thumbnail con `createThumbnail(blob, 400)` → `file_blob`.
        *   Guarda original completo → `file_blob_full`.
    *   **Para videos:**
        *   Genera poster con `generateVideoThumbnailSimple(blob, 256)` → `file_blob`.
        *   Guarda video completo → `file_blob_full`.
    *   Actualiza Dexie con ambos blobs.
    *   **Cleanup Automático:** Tras guardar video, ejecuta `cleanupOldVideoBlobs(10)` en background.

*   **`cleanupOldVideoBlobs(keepCount = 10)`:**
    *   Query: Busca todos los videos con `file_blob_full`, ordenados por `blob_full_stored_at`.
    *   Mantiene solo los `keepCount` más recientes.
    *   Para videos antiguos: **Elimina `file_blob_full`** pero **preserva `file_blob`** (thumbnail).
    *   Resultado: Cards siempre visibles, videos completos solo para los 10 más recientes.

*   **`cleanupOldBlobs(keepCount = 100)`:**
    *   Limpia thumbnails antiguos (generales) si superan 100 items.

**`src/hooks/useBlobAutoDownloader.js`**
*   **Trigger:** Detecta tareas con `status === 'completed'` **Y** `!file_blob` **Y** `asset_url` presente.
*   **Lógica:**
    *   Query optimizada: Solo trae tareas que necesitan descarga (filtro a nivel Dexie).
    *   Detecta tipo de media con `getMediaType(task)` (imagen vs video).
    *   Llama a `downloadAndStoreBlob(taskId, asset_url, type)`.
    *   **Health Check System:** Ejecuta escaneo cada 30s para detectar y reparar tareas con blobs faltantes.
*   **Re-intentos:** Gestiona fallos con contador `failedAttemptsRef` (max 3 reintentos).
*   **Cancelación:** Usa `AbortController` para cancelar descargas en vuelo si el componente se desmonta.

### 5.2. Visualización de Media

**`src/hooks/useMediaUrl.js`**

Prioridad de resolución de URL:
1.  **Local Blob:** Si `task.file_blob` existe → `URL.createObjectURL(blob)`.
2.  **Asset URL:** Si no hay blob → `task.asset_url` (URL firmada remota).
3.  **Thumbnail URL:** Fallback temporal mientras carga.

**Optimización:** Usa `blob_stored_at` como memoization key para evitar recrear Object URLs innecesariamente.

**`src/components/modals/MediaViewerModal.jsx`**

Lógica de selección de blob según contexto:

```javascript
const itemForDisplay = useMemo(() => {
  // Para Videos:
  if (currentItem.type === 'video') {
    if (currentItem.file_blob_full) {
      // Video completo local disponible → Reproducción local
      return { ...currentItem, file_blob: currentItem.file_blob_full };
    } else {
      // Sin video completo → Streaming desde asset_url
      return { ...currentItem, file_blob: null };
    }
  }
  
  // Para Imágenes:
  if (currentItem.file_blob_full) {
    // Imagen HD local → Display local
    return { ...currentItem, file_blob: currentItem.file_blob_full };
  }
  
  return currentItem;
}, [currentItem]);
```

**Comportamiento en Modal:**
*   **Imagen nueva:** Muestra HD local (instantáneo, offline).
*   **Imagen antigua:** Muestra HD local si existe, sino usa `asset_url`.
*   **Video nuevo (Top 10):** Reproduce desde blob local completo.
*   **Video antiguo:** Streaming desde `asset_url` → Se descarga automáticamente para próxima vez.

### 5.3. Renovación de URLs (Signed URL Renewal)
**Hook:** `useSignedUrlRenewal.js`
*   **Problema:** URLs firmadas de GCS expiran después de 12h.
*   **Intervalo:** Check cada 6 horas.
*   **Condición:** Tareas completadas donde `expiresAt - now < 2 hours` **Y** `!file_blob` (sin blob local).
*   **Acción:**
    1.  Recoge `gcs_paths` de tareas que necesitan renovación.
    2.  Llama API `getSignedUrlsBatch(paths)`.
    3.  Actualiza `asset_url` y `results.expiresAt` en Dexie.
*   **Cleanup Integrado:** También ejecuta `cleanupOldBlobs()` cada 24h.

### 5.4. Performance & Memory Management
*   **Object URLs:** `useMediaUrl` usa `useRef` y cleanup para `URL.revokeObjectURL()` evitando memory leaks.
*   **Memoization:** `blob_stored_at` se usa como dependency key para evitar recrear URLs.
*   **Garbage Collection:** 
    *   Imágenes: Mantiene 100 thumbnails más recientes.
    *   Videos: Mantiene 10 videos completos más recientes.
    *   Limpieza automática tras cada descarga.

### 5.5. Métricas de Espacio

**Sin Cleanup:**
*   100 imágenes: ~250-500MB
*   20 videos: ~300-500MB  
*   **Total:** ~600-1GB (riesgo de cuota)

**Con Cleanup Automático:**
*   100 imágenes (thumbnails): ~10MB
*   100 imágenes (completas): ~250-500MB
*   20 videos (thumbnails): ~1MB
*   10 videos (completos): ~150-250MB
*   **Total:** ~400-750MB (sostenible)

---

## 6. GESTIÓN DE ESTADO (ZUSTAND & QUERY)

### Stores Globales (Zustand)
1.  **`useUserStore`**:
    *   Session, Auth Loading, User Profile.
    *   Créditos: `computed(purchased + subscription)`.
2.  **`useLibraryStore`**:
    *   **Selection:** `selectedIds` (Set), `isSelectionMode`.
    *   **View:** 'grid' | 'list'.
    *   **Filters:** `filterStatus`, `filterProjectId`.
    *   **Acciones:** `toggleSelection`, `selectAll`, `clearSelection`.
3.  **`useModelsStore`**: Configuración de modelos disponibles.
4.  **`useUIStore`**: UI global (Modales, Toasts).
5.  **`useProjectsStore`**: Gestión de proyectos y ID activo.

### React Query
*   Uso principal: Fetching de datos de servidor no críticos para tiempo real (ej. lista de proyectos, perfil de usuario).
*   Config: Cache Time 5-10 min, Stale Time configurable.

**Orquestación de Filtros y Consultas (ej. `LibraryPage.jsx`)**
Un patrón clave es cómo el estado de los filtros de `useLibraryStore` se aplica a las consultas de `useLibraryQuery`. Componentes como `LibraryPage.jsx` actúan como orquestadores, suscribiéndose a los filtros de `useLibraryStore` y pasando estos valores como propiedades al `useLibraryQuery`, que a su vez consulta Dexie. Este desacoplamiento mantiene el store limpio y el hook de consulta reutilizable.

---

## 7. PAYLOAD BUILDERS (Estructuras JSON)

**Gemini (`geminiTaskBuilder.js`)**
```javascript
{
  model_id,
  parts: [
    { type: "image", data: base64 }, // Opcional (Multimodal)
    { type: "text", data: prompt }
  ],
  parameters: { aspectRatio, textRendering, thinkingMode, googleSearchGrounding }
}
```

**Imagen (`imageTaskBuilder.js`)**
```javascript
{
  model_id,
  parts: [{ type: "text", data: prompt }],
  parameters: {
    aspectRatio,
    numberOfImages,  // 1-4
    personGeneration, // "allow_adult"
    sampleImageSize   // "2K"
  }
}
```

**Veo (`videoTaskBuilder.js`)**
```javascript
{
  model_id,
  parts: [{ type: "text", data: prompt }],
  provider_payload: {
    resolution,     // "1080p"
    aspectRatio,
    durationSeconds // 4, 6
  }
}
```

---

## 8. MANEJO DE ERRORES Y ELIMINACIÓN

### Eliminación (Delete)
**Flujo:** `useLibraryActions.js`
1.  **API Call:** `DELETE /api/v1/tasks/:id`
    *   Backend valida ownership.
    *   Intenta borrar GCS (Fallo permisos = Warning, no bloqueante).
    *   Borra registro Supabase.
2.  **Frontend Handling (Self-Healing):**
    *   `200 OK`: Borra de Dexie (`db.tasks.delete(id)`).
    *   `404 Not Found`: Asume que ya no existe en servidor. **Borra de Dexie** para sincronizar estado.
    *   `Other Error`: Muestra Toast error, mantiene tarea local.

### Normalización de Datos
*   **Status:** Backend envía `COMPLETED` → Frontend convierte a `completed` en:
    *   `taskService.updateLocalTaskWithBackendData`
    *   `useRealtimeTaskUpdater`
    *   `useTaskPolling`
*   **Asset URL Extraction:**
    ```javascript
    const assetUrl = task.asset_url || task.results?.asset_url || task.results?.url || null;
    ```

---

## 9. COMPONENTES VISUALES & OPTIMIZACIONES

### `GenerationGrid.jsx`
*   **Maquetación (Layout):** Utiliza un layout de columnas CSS (`columns-1 sm:columns-2 ...`) para crear un efecto de "masonry" (mampostería).
*   **Implementación Actual:** Renderiza items paginados mediante `PaginatedLibraryGrid`.
*   **Optimización:** Utiliza `React.memo` con comparación profunda de props (`id`, `status`, `blob_stored_at`) para evitar re-renders innecesarios.

### `MediaCard.jsx` (Unificado)
*   **Componente Híbrido:** Maneja vistas 'grid' y 'list' internamente para preservar el estado de montaje y carga de imágenes al cambiar de vista.
*   **Optimizaciones Críticas:**
    *   **Prompt Extraction:** Lógica inteligente para extraer el texto del prompt en payloads multimodales (evita renderizar base64 como texto).
    *   **Store Selector:** Suscripción selectiva a `useMediaViewerStore` (`state => state.openViewer`) para evitar re-renders masivos al abrir el visor.
*   **Memoization:** `React.memo` robusto que vigila cambios en `status`, `selection` y `blob_stored_at`.
*   **Media URL:** Usa `useMediaUrl(item, true)` para priorizar thumbnail (`file_blob`) en cards.

### `MediaViewerModal.jsx` (Modal de Visualización)
*   **Componente Principal:** Modal full-screen para visualización de media en alta calidad.
*   **Sistema de Swap Inteligente:**
    ```javascript
    // Para Videos: Solo usa file_blob_full si existe
    if (currentItem.type === 'video') {
      if (currentItem.file_blob_full) {
        // Reproducción local
        itemForDisplay = { ...currentItem, file_blob: currentItem.file_blob_full };
      } else {
        // Streaming remoto
        itemForDisplay = { ...currentItem, file_blob: null };
      }
    }
    // Para Imágenes: Siempre usa file_blob_full si existe
    if (currentItem.file_blob_full) {
      itemForDisplay = { ...currentItem, file_blob: currentItem.file_blob_full };
    }
    ```
*   **Navegación:** Soporte para múltiples items con flechas (prev/next).
*   **Info Panel:** Muestra metadata (prompt, modelo, parámetros) con botones de copia.

### `DownloadMenu.jsx` (Descarga de Assets)
*   **Descarga Real:** Implementa `fetch() -> blob -> download` para forzar descarga local (evita que se abra en nueva pestaña por CORS).
*   **Prioridad de URL:** Usa `item.asset_url || item.results?.asset_url || displayUrl` para garantizar acceso a original HD.
*   **Opciones de Upscale:** Para imágenes, ofrece opciones de upscale 2x/4x antes de descargar.
*   **Manejo de Errores:** Fallback a `window.open()` si fetch falla por restricciones CORS.

### Hooks Optimizations
*   **`useBlobAutoDownloader.js`:**
    *   **Query Eficiente:** Consulta directa a Dexie filtrando por `status='completed' && !file_blob`, cargando en memoria solo las tareas que requieren descarga.
    *   **Sistema Dual:** Descarga y almacena tanto thumbnail como blob completo por cada asset.
    *   **Health Check:** Sistema de verificación cada 30s que detecta y repara tareas con blobs faltantes.
    *   **Re-intentos:** Gestión de fallos con máximo 3 reintentos por tarea.
*   **`useMediaUrl.js`:**
    *   **Stable Object URLs:** Utiliza `blob_stored_at` como memoization key para evitar recrear URLs innecesariamente.
    *   **Cleanup Automático:** Revoca Object URLs al desmontar componente para evitar memory leaks.
    *   **Priorización Inteligente:** Blob local > Asset URL > Thumbnail URL.
*   **Dependency Arrays:**
    ```javascript
    // ✅ Correcto: IDs string
    const activeTaskIds = activeTasks?.map(t => t.id).join(',');
    useEffect(() => {}, [activeTaskIds]);
    ```
*   **Cleanup:**
    *   Websockets: `channel.unsubscribe()`
    *   Intervals: `clearInterval(id)`
    *   Blobs: `URL.revokeObjectURL(url)`
    *   Mounted Ref: `useRef(true)` para evitar actualizaciones en componentes desmontados.

---

## 10. STORAGE & LÍMITES DEL NAVEGADOR

### Cuotas de IndexedDB por Navegador

**Chrome/Edge:**
- Límite: ~60% del espacio libre en disco
- Ejemplo: 100GB libres = ~60GB disponibles para IndexedDB
- Eviction: Bajo presión de almacenamiento, borra datos de origen LRU (Least Recently Used)

**Firefox:**
- Quote: Hasta 2GB por origen sin solicitar permiso
- Persistente: Requiere permiso del usuario para más

**Safari:**
- Quote: Más restrictivo (~1GB)
- Limpieza: Agresiva después de 7 días sin uso

### Estrategia de Gestión (Implementada)

**Blobs Dual por Tipo:**
```
Imagen:
├─ file_blob (thumbnail 400px): ~100KB
└─ file_blob_full (original): ~2-5MB
= ~2.1-5.1MB por imagen

Video:
├─ file_blob (poster 256px): ~50KB  
└─ file_blob_full (completo): ~5-50MB (según duración)
= ~5-50MB por video
```

**Cleanup Automático:**
- **Imágenes:** Mantiene 100 más recientes (thumbnails + completas) = ~250-500MB
- **Videos:** Mantiene 10 completos más recientes = ~150-250MB
- **Total estimado:** ~400-750MB

**Limpieza Manual:**
```javascript
// Usuario puede forzar limpieza desde Settings
import { cleanupOldBlobs, cleanupOldVideoBlobs } from './services/blobService';

// Liberar espacio de videos antiguos
await cleanupOldVideoBlobs(5); // Mantiene solo 5 videos

// Liberar espacio general
await cleanupOldBlobs(50); // Mantiene solo 50 items
```

### Monitoreo de Storage

**API Navigator.storage (Modern Browsers):**
```javascript
if ('storage' in navigator && 'estimate' in navigator.storage) {
  const {usage, quota} = await navigator.storage.estimate();
  console.log(`Usando ${usage} de ${quota} bytes (${(usage/quota*100).toFixed(1)}%)`);
}
```

**Hook Propuesto (Futuro):**
```javascript
// src/hooks/useStorageMonitor.js
export const useStorageMonitor = () => {
  const [usage, setUsage] = useState(0);
  const [quota, setQuota] = useState(0);
  const [percentage, setPercentage] = useState(0);
  
  // Check storage cada 5 minutos
  // Alert al usuario si > 80%
  // Sugerir cleanup si > 90%
};
```

### Mejores Prácticas

1. **No almacenar assets innecesarios:** El sistema actual ya implementa esto con cleanup automático.
2. **Priorizar thumbnails sobre originales:** Cards siempre usan thumbnails (rápido y ligero).
3. **Cleanup periódico:** Ejecutado automáticamente tras cada descarga de video.
4. **Fallback a streaming:** Videos antiguos sin blob completo usan `asset_url` (GCS streaming).
5. **Usuario informado:** (Pendiente) Dashboard de storage mostrando uso actual y opciones de limpieza.

---

## 11. FUNCIONALIDADES PENDIENTES / EN DESARROLLO

1.  **Selection Mode & Batch Actions:**
    *   UI para seleccionar múltiples items y ejecutar acciones en lote (Borrar, Mover a proyecto).
    *   Lógica implementada en Store, falta UI completa en Action Bar.
2.  **Storage Monitoring:**
    *   Hook `useStorage` para alertar si el uso de IndexedDB supera el 90%.
3.  **Activity Tracking:**
    *   Manejo de propiedad `is_seen` para notificaciones de "Nuevos resultados".

---

## 12. FLUJO END-TO-END (RESUMEN)

### Creación y Generación
1.  Usuario crea tarea → **Backend** recibe y confirma (Pessimistic).
2.  **Frontend** guarda en Dexie (`pending`).
3.  **Worker** genera media, sube a GCS, actualiza Supabase (`COMPLETED`).
4.  **Frontend** (Realtime/Polling) detecta cambio → Actualiza Dexie (`completed`, `asset_url`).

### Descarga Automática (Sistema Dual)
5.  **`useBlobAutoDownloader`** detecta tarea completada sin blobs:
    *   **Para Imágenes:**
        1.  Descarga asset original desde `asset_url`.
        2.  Genera thumbnail 400px → `file_blob`.
        3.  Guarda imagen completa → `file_blob_full`.
        4.  Actualiza Dexie con ambos blobs.
    *   **Para Videos:**
        1.  Descarga video original desde `asset_url`.
        2.  Genera poster 256px → `file_blob`.
        3.  Guarda video completo → `file_blob_full`.
        4.  Actualiza Dexie con ambos blobs.
        5.  **Ejecuta cleanup:** Mantiene solo últimos 10 videos completos.

### Visualización
6.  **En Cards/Grid:**
    *   `useMediaUrl(item, true)` detecta `file_blob` → Crea Object URL.
    *   Usuario ve miniatura instantáneamente (100% offline).
    
7.  **En Modal:**
    *   **Imágenes:** `MediaViewerModal` usa `file_blob_full` → Muestra HD local.
    *   **Videos (Top 10):** Usa `file_blob_full` → Reproduce localmente.
    *   **Videos (antiguos):** Usa `asset_url` → Streaming remoto + descarga para próxima vez.

### Mantenimiento en Background
8.  **`useSignedUrlRenewal`** (cada 6h):
    *   Renueva URLs próximas a expirar (solo para items sin blob local).
    *   Ejecuta `cleanupOldBlobs()` cada 24h.

### Resultado Final
- **Cards:** Siempre rápidas (~100KB por imagen, ~50KB por video).
- **Modal:** Calidad completa disponible localmente.
- **Espacio:** ~400-750MB sostenible con cleanup automático.
- **Experiencia:** 100% offline después de primera descarga.