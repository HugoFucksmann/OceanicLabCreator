#!/bin/bash

# ================================================
# DEPLOY A CLOUD RUN
# ================================================
# Construye imagen localmente y despliega a Cloud Run

set -e

echo "🚀 DEPLOY A CLOUD RUN"
echo "===================="

PROJECT_ID="oceanic-test-475921"
REGION="us-central1"
IMAGE="gcr.io/$PROJECT_ID/api-service"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

cd "$(dirname "$0")/.."

# ================================================
# PASO 1: Configurar Docker para GCR
# ================================================
echo -e "\n${YELLOW}🔑 Configurando Docker...${NC}"
gcloud auth configure-docker gcr.io --quiet

# ================================================
# PASO 2: Construir imagen
# ================================================
echo -e "\n${YELLOW}🐳 Construyendo imagen...${NC}"
docker build -f Dockerfile.cloudrun -t $IMAGE .

echo -e "${GREEN}✅ Imagen construida ($(docker images $IMAGE --format '{{.Size}}'))${NC}"

# ================================================
# PASO 3: Subir a GCR
# ================================================
echo -e "\n${YELLOW}⬆️  Subiendo a Google Container Registry...${NC}"
docker push $IMAGE

# ================================================
# PASO 4: Desplegar a Cloud Run
# ================================================
echo -e "\n${YELLOW}🚀 Desplegando a Cloud Run...${NC}"

gcloud run deploy api-service \
  --image=$IMAGE \
  --region=$REGION \
  --project=$PROJECT_ID \
  --platform=managed \
  --allow-unauthenticated \
  --memory=1Gi \
  --cpu=1 \
  --timeout=540s \
  --min-instances=0 \
  --max-instances=10 \
  --port=8080 \
  --set-env-vars="NODE_ENV=production" \
  --set-env-vars="SUPABASE_URL=https://aksafzgylkllcjvxxkre.supabase.co" \
  --set-env-vars="SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFrc2Fmemd5bGtsbGNqdnh4a3JlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MzU2NDU0MSwiZXhwIjoyMDY5MTQwNTQxfQ.AjXtPRTc9s43mbfs-PYIOZGOhtzdfnBhGskeo7NokKc" \
  --set-env-vars="GOOGLE_CLOUD_PROJECT=oceanic-test-475921" \
  --set-env-vars="GOOGLE_CLOUD_LOCATION=us-central1"

API_URL=$(gcloud run services describe api-service --region=$REGION --project=$PROJECT_ID --format='value(status.url)')

echo -e "\n${GREEN}======================================"
echo "✅ DESPLEGADO EXITOSAMENTE"
echo "======================================${NC}"
echo ""
echo "📋 URL: $API_URL"
echo ""
echo -e "${YELLOW}🧪 Probar:${NC}"
echo "   curl $API_URL/health"
