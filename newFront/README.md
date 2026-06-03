# Oceanic Lab - Frontend (newFront)

## 📋 Descripción

Frontend moderno para Oceanic Lab, una plataforma de generación de contenido con IA que soporta imágenes (Gemini, Imagen) y videos (Veo).

> 📚 **Documentación Completa**: Ver [DOCS_INDEX.md](./DOCS_INDEX.md) para el índice completo de documentación.

## 🚀 Stack Tecnológico

- **Framework**: React 18 + Vite
- **Lenguaje**: JavaScript (JSX)
- **Estilos**: Tailwind CSS
- **Estado Global**: Zustand
- **Data Fetching**: @tanstack/react-query
- **Base de Datos Local**: Dexie.js (IndexedDB)
- **Autenticación**: Supabase Auth
- **Real-time**: Supabase Realtime
- **Routing**: React Router

## 📁 Estructura del Proyecto

```
src/
├── api/                    # Clientes API para backend
│   ├── tasks.js           # CRUD de tareas
│   └── ...
├── components/            # Componentes React
│   ├── generations/       # Componentes de generación
│   │   ├── GenMediaCard.jsx
│   │   ├── GenMediaCardContainer.jsx
│   │   ├── GenerationGrid.jsx
│   │   └── ListCard.jsx
│   └── ...
├── db/                    # Configuración Dexie (IndexedDB)
│   └── index.js
├── hooks/                 # Custom React Hooks
│   ├── queries/          # React Query hooks
│   ├── useLibraryQuery.js
│   ├── useRealtimeTaskUpdater.js
│   ├── useTaskPolling.js
│   ├── useTaskCreation.js
│   └── useMediaUrl.js
├── lib/                   # Utilidades y configuración
│   ├── builders/         # Constructores de payloads
│   │   ├── geminiTaskBuilder.js
│   │   ├── imageTaskBuilder.js
│   │   └── videoTaskBuilder.js
│   └── supabase.js
├── pages/                # Páginas de la aplicación
│   ├── GenerationPage.jsx
│   ├── LibraryPage.jsx
│   └── ...
├── services/             # Lógica de negocio
│   └── taskService.js
├── store/                # Zustand stores
│   ├── useUserStore.js
│   ├── useModelsStore.js
│   ├── useLibraryStore.js
│   └── ...
├── App.jsx
└── main.jsx
```

## 🔄 Flujo de Generación de Tareas

### 1. Creación de Tarea (Optimistic UI)

```
Usuario → GenerationPage → useTaskCreation
  ↓
taskService.validateCreationParams()
  ↓
taskService.buildPayload() (según familia: gemini/imagen/veo)
  ↓
taskService.createLocalTask() → Dexie (status: 'pending')
  ↓
UI actualiza INMEDIATAMENTE ✅
  ↓
API Backend (createTask)
  ↓
taskService.updateLocalTaskWithBackendData()
```

### 2. Procesamiento en Worker

```
Worker procesa tarea
  ↓
Actualiza Supabase (status: 'COMPLETED', results: { asset_url, ... })
  ↓
Supabase Realtime emite evento
```

### 3. Actualización en Frontend

**Opción A: Real-time (Preferido)**
```
useRealtimeTaskUpdater escucha evento
  ↓
Normaliza status a lowercase
  ↓
Actualiza Dexie
  ↓
UI actualiza automáticamente ✅
```

**Opción B: Polling (Fallback)**
```
useTaskPolling ejecuta cada 5s
  ↓
Consulta Supabase para tareas activas
  ↓
Detecta cambios
  ↓
Actualiza Dexie
  ↓
UI actualiza automáticamente ✅
```

## 🎯 Características Clave

### ✅ Optimistic UI
- Las tareas aparecen inmediatamente al crearlas
- Estado local en Dexie sincronizado con backend

### ✅ Real-time Updates
- Supabase Realtime para actualizaciones instantáneas
- Polling como fallback (5 segundos)

### ✅ Optimizaciones de Performance
- React.memo en componentes clave
- useCallback para event handlers
- useMemo para valores computados
- React Query caching (5-10 min)
- Dexie indexing para queries rápidas

### ✅ Soporte Multi-Modelo
- **Gemini**: Generación de imágenes con soporte para input images
- **Imagen**: Generación de imágenes (Imagen 3, Imagen 4)
- **Veo**: Generación de videos

## 🔧 Instalación y Desarrollo

```bash
# Instalar dependencias
npm install

# Desarrollo
npm run dev

# Build para producción
npm run build

# Preview de producción
npm run preview
```

## 🗄️ Base de Datos Local (Dexie)

### Schema v5 (Actual)
```javascript
{
  tasks: 'id, created_at, status, projectId, storage_path, signed_asset_url_expires_at, [status+is_seen]'
}
```

### Campos Importantes
- `id`: UUID de la tarea
- `status`: 'pending' | 'processing' | 'completed' | 'failed' (lowercase)
- `type`: 'image' | 'video'
- `model_id`: ID del modelo usado
- `model_family`: 'gemini' | 'imagen' | 'veo'
- `payload`: Objeto con parts y parameters
- `asset_url`: URL del asset generado
- `thumbnail_url`: URL del thumbnail
- `results`: JSONB con resultados del worker

## 🔐 Variables de Entorno

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_BASE_URL=http://localhost:3000/api
```

## 📊 Monitoreo y Debugging

### Logs de Consola
- `[App]` - Renderizado de componente principal
- `[Realtime]` - Eventos de Supabase Realtime
- `[Polling]` - Actualizaciones por polling
- `[createLocalTask]` - Creación de tareas locales
- `[taskService]` - Operaciones de taskService
- `[useMediaUrl]` - Fetching de URLs de media

### Verificar Funcionamiento
1. Abrir DevTools → Console
2. Buscar `[Realtime] ✅ Successfully subscribed`
3. Al generar, ver `[createLocalTask] Inserting task into Dexie`
4. Al completar, ver `[Realtime] Updating task` o `[Polling] Updating task`

## 🐛 Troubleshooting

### Las tareas no se actualizan
1. Verificar que Realtime esté habilitado en Supabase
2. Verificar políticas RLS en tabla `tasks`
3. Revisar logs de consola para errores
4. El polling debería funcionar como fallback

### Status mismatch
- Backend devuelve status en MAYÚSCULAS
- Frontend normaliza a lowercase automáticamente
- Si ves problemas, verificar que la normalización esté activa

### Asset URL no aparece
- Verificar que worker esté agregando `asset_url` a `results`
- Verificar que `useMediaUrl` esté extrayendo correctamente
- Revisar logs de `[taskService]` para ver datos recibidos

## 📚 Documentación Adicional

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Arquitectura detallada
- [DESIGN_GUIDE.md](./DESIGN_GUIDE.md) - Guía de diseño
- [db/README.md](./db/README.md) - Schema de Dexie

## 🤝 Contribuir

1. Seguir las convenciones de código existentes
2. Usar React.memo, useCallback, useMemo apropiadamente
3. Agregar logs con prefijos consistentes
4. Documentar cambios en schema de Dexie
5. Actualizar esta documentación

## 📝 Changelog

### v2.0.0 (2025-11-21)
- ✅ Flujo de generación completamente funcional
- ✅ Real-time updates con Supabase
- ✅ Polling fallback implementado
- ✅ Optimizaciones de performance
- ✅ Soporte para Gemini, Imagen y Veo
- ✅ Status normalization
- ✅ Asset URL extraction from results
- ✅ Type field para image/video
- ✅ Model metadata en tareas locales
