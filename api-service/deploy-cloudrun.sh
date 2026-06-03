#!/bin/bash

# Script para deployar a Cloud Run con variables de entorno
echo "🔧 Preparando deploy para Cloud Run..."

cd "$(dirname "$0")"

# 1. Build shared
echo "📦 Building shared..."
cd ../shared
npm run build
cd ../api-service

# 2. Build api-service  
echo "📦 Building api-service..."
npm run build

# 3. Crear directorio .cloudrun
echo "📁 Preparando archivos..."
rm -rf .cloudrun
mkdir -p .cloudrun/shared

# 4. Copiar shared
cp -r ../shared/dist .cloudrun/shared/
cp ../shared/package.json .cloudrun/shared/

# 5. Copiar api-service compilado
cp -r dist .cloudrun/
cp package.json .cloudrun/package-temp.json

# 5.5 Copiar credenciales de Google Cloud
echo "🔑 Copiando credenciales de Google Cloud..."
mkdir -p .cloudrun/credentials
if [ -f "../../credentials/oceanic-test-475921-dfd4c4c71dde-api.json" ]; then
  cp ../../credentials/oceanic-test-475921-dfd4c4c71dde-api.json .cloudrun/credentials/
  echo "  ✓ Credenciales copiadas"
else
  echo "  ⚠️  Advertencia: Archivo de credenciales no encontrado"
fi

# 6. Modificar package.json
cd .cloudrun
sed 's/"@oceaniclab\/shared": "workspace:\*"/"@oceaniclab\/shared": "file:\.\/shared"/g' package-temp.json > package.json
rm package-temp.json

# 7. Instalar dependencies
echo "📦 Instalando dependencies..."
npm install --production

# 8. Copiar Dockerfile
cp ../Dockerfile.simple ./Dockerfile

# 9. Leer variables de entorno del .env.local
echo "🔑 Cargando variables de entorno..."
source ../../.env.local

# 10. Deploy a Cloud Run con todas las env vars
echo "🚀 Desplegando a Cloud Run..."
gcloud run deploy api-service \
  --source . \
  --region southamerica-east1 \
  --allow-unauthenticated \
  --platform managed \
  --memory 1Gi \
  --cpu 1 \
  --timeout 540 \
  --min-instances 0 \
  --max-instances 10 \
  --set-env-vars="NODE_ENV=production,\
SUPABASE_URL=$SUPABASE_URL,\
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY,\
GCS_TEMP_BUCKET_NAME=$GCS_TEMP_BUCKET_NAME,\
GCS_FINAL_BUCKET_NAME=$GCS_FINAL_BUCKET_NAME,\
GCP_PROJECT_ID=$GCP_PROJECT_ID,\
GEMINI_API_KEY=$GEMINI_API_KEY,\
GEMINI_API_KEY_WORKER=$GEMINI_API_KEY_WORKER,\
MP_ACCESS_TOKEN=$MP_ACCESS_TOKEN,\
MP_WEBHOOK_SECRET=$MP_WEBHOOK_SECRET,\
STABILITY_API_KEY=$STABILITY_API_KEY,\
POLLO_API_KEY=$POLLO_API_KEY,\
POLLO_WEBHOOK_SECRET=$POLLO_WEBHOOK_SECRET,\
GOOGLE_APPLICATION_CREDENTIALS=/app/credentials/oceanic-test-475921-dfd4c4c71dde-api.json" \
  --no-cpu-throttling

# Obtener la URL del servicio
SERVICE_URL=$(gcloud run services describe api-service --region southamerica-east1 --format='value(status.url)')

echo ""
echo "✅ Deploy completado!"
echo "🌐 URL del servicio: $SERVICE_URL"
echo "🩺 Health check: $SERVICE_URL/health"
echo ""
echo "📝 Próximos pasos:"
echo "1. Prueba el health check: curl $SERVICE_URL/health"
echo "2. Actualiza FRONTEND_URL en el frontend con esta URL"
echo "3. Configura el webhook de MercadoPago con: $SERVICE_URL/api/v1/webhooks/mercadopago"
