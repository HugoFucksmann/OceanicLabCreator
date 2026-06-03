# OceanicLab Creator - Backend

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white) ![Google Cloud](https://img.shields.io/badge/Google_Cloud-4285F4?style=for-the-badge&logo=google-cloud&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

Bienvenido al backend de **OceanicLab Creator**. Este repositorio contiene la lógica de negocio, la gestión de datos y la infraestructura de procesamiento asíncrono que impulsa la plataforma de creación de contenido con IA.

## 📜 Visión General de la Arquitectura

Este backend está diseñado como un sistema desacoplado y escalable que sigue un patrón **Backend-for-Frontend (BFF)**. La arquitectura se divide en dos microservicios principales que se ejecutan en **Google Cloud Run**:

1.  **`api-service` (Público):** Es el punto de entrada principal para el frontend. Se encarga de la autenticación, la validación de solicitudes, la gestión de créditos y de encolar tareas pesadas.
2.  **`worker-service` (Privado):** Es un procesador de fondo que no está expuesto públicamente. Recibe tareas del `api-service` a través de una cola (`Google Cloud Tasks`) y ejecuta los trabajos de larga duración, como la comunicación con las APIs de IA.

### Flujo de una Petición

Un flujo de generación típico se ve así:

```
[Frontend] -> [API Gateway] -> [API Service] -> [Cloud Tasks] -> [Worker Service]
     |                                                                 |
     | <-------------------- [Supabase Realtime] <---------------------|
     |                               (Notificación)
     |
     |-> [API Service] -> [GCS Signed URL] -> [Frontend]
        (Solicita acceso al medio)
```

## ✨ Características Principales

- **Procesamiento Asíncrono:** Las tareas pesadas como la generación de imágenes o videos no bloquean al usuario. El sistema responde instantáneamente con un `jobId` y notifica al frontend en tiempo real cuando el trabajo está completo.
- **Seguridad:** Las peticiones se validan con JWTs de Supabase. Los servicios de procesamiento pesado son privados y solo accesibles a través de la cola de tareas. El acceso a los medios generados se realiza a través de URLs firmadas de corta duración.
- **Escalabilidad:** Construido sobre servicios serverless de Google Cloud (Cloud Run, Cloud Tasks) que escalan automáticamente según la demanda.
- **Gestión de Créditos:** Lógica de negocio integrada para gestionar y deducir créditos de los usuarios por cada operación.

## 🚀 Paquetes del Monorepo

Este monorepo utiliza [pnpm Workspaces](https://pnpm.io/workspaces) y está compuesto por los siguientes paquetes:

| Paquete                                       | Descripción                                                                                               |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 📂 **[`api-service/`](./api-service/)**       | Servicio Express.js público que maneja las peticiones HTTP, la lógica de negocio y la creación de tareas. |
| 📂 **[`worker-service/`](./worker-service/)** | Servicio Express.js privado que procesa las tareas pesadas en segundo plano.                              |
| 📦 **[`shared/`](./shared/)**                 | Paquete interno con tipos de TypeScript, clientes y utilidades compartidas entre los servicios.           |

## 🛠️ Cómo Empezar (Desarrollo Local)

La nueva estructura de monorepo simplifica la configuración y ejecución del proyecto.

### Requisitos Previos

- Node.js (v18 o superior)
- [pnpm](https://pnpm.io/installation)
- [ngrok](https://ngrok.com/) (para exponer el `worker-service` a Google Cloud Tasks)

### 1. Instalación

Clona el repositorio e instala todas las dependencias de los workspaces desde la raíz del proyecto. **No es necesario instalar dependencias en cada subdirectorio.**

```bash
pnpm install
```

### 2. Configuración de Entorno

Cada servicio necesita su propio archivo de variables de entorno:

- **`api-service`**: Crea un archivo `api-service/.env`.
- **`worker-service`**: Crea un archivo `worker-service/.env`.

Utiliza los archivos `.env.example` (si existen) como guía. El `worker-service` se ejecutará en el puerto `8081` por defecto.

### 3. Exponer el Worker con ngrok

Para que Google Cloud Tasks pueda enviar tareas a tu máquina local, el `worker-service` debe ser accesible desde internet. Abre una terminal y ejecuta:

```bash
ngrok http 8081
```

`ngrok` te dará una URL pública HTTPS. **Copia esta URL y pégala como el valor de `WORK-ER_URL` en el archivo `.env` del `api-service`**.

### 4. Ejecutar los Servicios

Abre dos terminales separadas en la raíz del proyecto para iniciar cada servicio en modo de desarrollo:

**Terminal 1: Iniciar `api-service`**

```bash
pnpm run dev:api
```

**Terminal 2: Iniciar `worker-service`**

```bash
pnpm run dev:worker
```

¡Listo! El sistema completo está funcionando localmente. Las peticiones al `api-service` (por defecto en `http://localhost:3000`) crearán tareas que invocarán a tu `worker-service` local a través de ngrok.

deprecated-react-native-prop-types

react-native-gesture-handler

react-native-maps

react-native-qrcode-scanner

react-native-reanimated

react-native-screens

react-query
