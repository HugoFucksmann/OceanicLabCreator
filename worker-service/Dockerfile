FROM node:18-slim

WORKDIR /usr/src/app

# Copia todos los archivos de configuración y de paquetes
COPY . ./

# Instala pnpm y todas las dependencias
RUN npm install -g pnpm && pnpm install

# Compila el workspace
RUN pnpm --filter @oceaniclab/worker-service... build

# Expone el puerto
EXPOSE 8080

# Cambia al directorio del servicio para iniciar el servidor
WORKDIR /usr/src/app/worker-service

# Comando para iniciar el servidor
CMD [ "pnpm", "start" ]
