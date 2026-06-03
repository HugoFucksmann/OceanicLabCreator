#!/bin/bash

# Script para preparar el deploy de api-service a Cloud Functions
# Copia shared como dependency local para evitar problemas con workspace:*

echo "🔧 Preparando deploy para Cloud Functions..."

cd "$(dirname "$0")"

# 1. Buildear shared
echo "📦 Building shared..."
cd ../shared
npm run build
cd ../api-service

# 2. Crear directorio temporal
echo "📁 Creando directorio temporal..."
rm -rf .deploy
mkdir -p .deploy/shared

# 3. Copiar archivos de shared compilados
echo "📋 Copiando shared..."
cp -r ../shared/dist .deploy/shared/
cp ../shared/package.json .deploy/shared/

# 4. Copiar archivos del api-service
echo "📋 Copiando api-service..."
cp -r dist .deploy/
cp index.js .deploy/
cp package.json .deploy/package-cf.json

# 5. Modificar package.json para usar shared local
echo "✏️  Modificando package.json..."
cd .deploy
cat package-cf.json | sed 's/"@oceaniclab\/shared": "workspace:\*"/"@oceaniclab\/shared": "file:\.\/shared"/g' > package.json
rm package-cf.json

# 6. Instalar dependencias
echo "📦 Instalando dependencias..."
npm install --production

# 7. Deploy
echo "🚀 Desplegando a Cloud Functions..."
gcloud functions deploy api-service \
  --gen2 \
  --runtime=nodejs20 \
  --region=us-central1 \
  --source=. \
  --entry-point=api \
  --trigger-http \
  --allow-unauthenticated \
  --memory=512MB \
  --timeout=540s

echo "✅ Deploy completado!"
