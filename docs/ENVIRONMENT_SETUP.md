# Guía de Configuración de Entornos

## Introducción

OceanicLab Creator usa diferentes configuraciones para desarrollo local, staging y producción. Esta guía explica cómo configurar cada entorno correctamente.

---

## Estructura de Archivos de Entorno

```
backendOceanic/
├── .env.example               # Template con todos los campos (sin valores reales)
├── .env.local                 # Desarrollo local (NUNCA commitear)
├── .env.production            # Producción (NUNCA commitear)
├── .env.production.template   # Template de producción (safe to commit)
└── newFront/
    ├── .env.development       # Frontend desarrollo
    └── .env.production        # Frontend producción
```

## ⚠️ Reglas de Seguridad

1. **NUNCA** commitear archivos `.env.local` o `.env.production` con credenciales reales
2. **SIEMPRE** usar el `.gitignore` actualizado que excluye archivos sensibles
3. **EN PRODUCCIÓN**, usar Cloud Run Secrets para credenciales sensibles
4. **ROTAR** secrets regularmente, especialmente después de cualquier leak

---

## Desarrollo Local

### 1. Copiar el template

```bash
cp .env.example .env.local
```

### 2. Configurar variables

Editar `.env.local` con tus valores de desarrollo:

```bash
# Supabase de desarrollo (o usa la misma para simplicidad)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# GCS buckets de desarrollo
GCS_TEMP_BUCKET_NAME=dev-oceaniclab-temp
GCS_FINAL_BUCKET_NAME=dev-oceaniclab-final

# Worker local
WORKER_URL=http://localhost:8081
# O con ngrok:
# WORKER_URL=https://xxx.ngrok-free.app
```

### 3. Ejecutar servicios

```bash
# Terminal 1: API Service
pnpm run dev:api

# Terminal 2: Worker Service
pnpm run dev:worker

# Terminal 3: Frontend
cd newFront && pnpm run dev
```

---

## Producción

### 1. Configurar Cloud Run Secrets

Las credenciales sensibles deben configurarse como secrets en Google Cloud:

```bash
# Crear secrets
echo -n "tu-service-role-key" | gcloud secrets create supabase-service-key --data-file=-
echo -n "tu-gemini-key" | gcloud secrets create gemini-api-key --data-file=-
echo -n "tu-mp-token" | gcloud secrets create mp-access-token --data-file=-

# Dar acceso al service account de Cloud Run
gcloud secrets add-iam-policy-binding supabase-service-key \
  --member="serviceAccount:YOUR-PROJECT@appspot.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 2. Configurar variables de entorno

El script `deploy-cloudrun.sh` configura las variables automáticamente desde `.env.production`.

Para usar secrets en lugar de variables:

```bash
gcloud run services update api-service \
  --update-secrets=SUPABASE_SERVICE_ROLE_KEY=supabase-service-key:latest
```

### 3. Deploy

```bash
cd api-service
./deploy-cloudrun.sh --prod
```

---

## Variables por Entorno

### Variables de Configuración (no sensibles)

| Variable | Desarrollo | Producción |
|----------|------------|------------|
| `NODE_ENV` | `development` | `production` |
| `PORT` | `3000` | `8080` |
| `GCS_TEMP_BUCKET_NAME` | `dev-oceaniclab-temp` | `oceaniclab-prod-temp` |
| `GCS_FINAL_BUCKET_NAME` | `dev-oceaniclab-final` | `oceaniclab-prod-final` |
| `MOCK_VIDEO_GENERATION` | `true` | `false` |
| `CORS_ORIGINS` | `http://localhost:*` | `https://oceaniclab.com` |

### Variables Sensibles (secrets)

| Variable | Dónde Configurar |
|----------|------------------|
| `SUPABASE_SERVICE_ROLE_KEY` | Cloud Run Secret |
| `SUPABASE_JWT_SECRET` | Cloud Run Secret |
| `GEMINI_API_KEY` | Cloud Run Secret |
| `MP_ACCESS_TOKEN` | Cloud Run Secret |
| `MP_WEBHOOK_SECRET` | Cloud Run Secret |
| `STABILITY_API_KEY` | Cloud Run Secret |
| `POLLO_API_KEY` | Cloud Run Secret |
| `ADMIN_SECRET` | Cloud Run Secret |
| `CRON_JOB_SECRET` | Cloud Run Secret |

---

## Frontend (newFront)

### Desarrollo

El archivo `.env.development` se usa automáticamente:

```bash
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...  # Clave ANON (pública, safe)
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

### Producción (Vercel)

Configurar en Vercel Dashboard → Settings → Environment Variables:

```
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_API_BASE_URL=https://api-service-xxx-uc.a.run.app/api/v1
```

---

## Separación de Bases de Datos

### Opción Recomendada: Proyectos Separados

Para aislamiento completo, crea proyectos Supabase separados:

1. **Desarrollo**: `oceanic-dev.supabase.co`
2. **Staging**: `oceanic-staging.supabase.co`  
3. **Producción**: `oceanic-prod.supabase.co`

### Opción Actual: Proyecto Único

Si usas un solo proyecto Supabase, considera:

1. Usar prefijos en tablas: `dev_tasks`, `prod_tasks`
2. O usar schemas: `development.tasks`, `production.tasks`
3. **Riesgo**: Datos de dev pueden contaminar prod

---

## Checklist de Deploy a Producción

- [ ] Generar nuevos secrets con `openssl rand -hex 32`
- [ ] Actualizar `ADMIN_SECRET` y `CRON_JOB_SECRET`
- [ ] Configurar secrets en Cloud Run
- [ ] Verificar `MOCK_VIDEO_GENERATION=false`
- [ ] Configurar CORS con dominios de producción
- [ ] Actualizar webhooks de MercadoPago con URL de producción
- [ ] Verificar GCS buckets de producción existen
- [ ] Probar health check después del deploy
- [ ] Verificar logs en Cloud Logging

---

## Troubleshooting

### Error: "Supabase URL is not defined"

Verificar que el archivo `.env.local` existe y contiene `SUPABASE_URL`.

### Error: "Failed to create Cloud Task"

Verificar que `WORKER_URL` apunta a un servicio accesible (ngrok en dev, Cloud Run en prod).

### Error: "CORS blocked"

Agregar el origen al `CORS_ORIGINS` en las variables de entorno.

### Videos no se generan en producción

Verificar que `MOCK_VIDEO_GENERATION=false` en producción.
