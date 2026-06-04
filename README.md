# OceanicLab Creator

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white) ![Google Cloud](https://img.shields.io/badge/Google_Cloud-4285F4?style=for-the-badge&logo=google-cloud&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white) ![Dexie.js](https://img.shields.io/badge/Dexie.js-Local--First-5C6BC0?style=for-the-badge&logo=databricks&logoColor=white)

**OceanicLab Creator** es una plataforma moderna y de alto rendimiento para la generación de contenido multimedia impulsada por Inteligencia Artificial (imágenes y videos). El proyecto está diseñado bajo un enfoque desacoplado, asíncrono y *local-first*, preparado para procesar tareas de larga duración sin interrumpir la experiencia de usuario.

Este repositorio está organizado como un **Monorepo** que gestiona de manera unificada tanto el frontend interactivo como los microservicios del backend.

---

## 🏗️ Arquitectura General del Sistema

La arquitectura de OceanicLab Creator sigue el patrón **Backend-for-Frontend (BFF)** combinado con procesamiento asíncrono en segundo plano para aislar al usuario de los tiempos de espera de las APIs de IA.

```
[Usuario / Interfaz]
   │
   ▼ (Creación Optimista en Dexie / IndexedDB local)
1. Petición HTTP (JWT) ──► [ api-service ] (BFF)
                               │
                               ├─► 2. Registra PENDING y descuenta créditos en [ Supabase DB ]
                               │
                               └─► 3. Encola tarea en [ Google Cloud Tasks ]
                                            │
                                            ▼ (HTTP POST asíncrono)
                                     [ worker-service ] (Worker)
                                            │
                                            ├─► 4. Ejecuta llamada externa a Google GenAI
                                            │
                                            ├─► 5. Sube imagen/video generado a [ Google Cloud Storage ]
                                            │
                                            └─► 6. Actualiza tarea a COMPLETED en [ Supabase DB ]
                                                        │
                                                        ▼ (Notificación instantánea Websocket)
                                     [ Supabase Realtime ] ──► Recibido por Frontend
                                                                      │
                                                                      ▼
                                                                [ IndexedDB / Dexie ]
                                                                (Guarda archivo en local como Blob)
```

### Componentes de la Arquitectura

1.  **Frontend (React SPA):** Aplicación interactiva construida con **React 19**, **Vite** y **TailwindCSS**. Emplea **Zustand** para la gestión de estados globales, **React Query** para fetching y sincronización remota, y **Dexie.js (IndexedDB)** como base de datos en el cliente.
2.  **api-service (Público):** Microservicio Express en Node.js/TypeScript que sirve como punto de acceso para el Frontend. Maneja la validación de tokens de Supabase, comprueba el balance de créditos del usuario, registra la tarea inicial con estado `PENDING` en la base de datos y la encola.
3.  **worker-service (Privado):** Microservicio Express dedicado al procesamiento asíncrono. Consume peticiones desde la cola de tareas, interactúa con los modelos de IA de Google (Gemini, Imagen, Veo), sube los resultados a Google Cloud Storage, y guarda el estado final del trabajo en Supabase.
4.  **shared (Interno):** Biblioteca compartida de TypeScript que contiene definiciones de tipos, validaciones comunes y clientes de infraestructura (GCS, Cloud Tasks) que comparten la API y el Worker. *Nota: Este módulo está planificado para integrarse directamente en los servicios en el futuro.*

---

## 🗄️ Estrategia de Datos y Almacenamiento

Para garantizar una experiencia fluida, optimizar costes de transferencia de red y manejar grandes volúmenes de multimedia, el sistema implementa una infraestructura híbrida:

*   **Supabase (PostgreSQL & Auth):**
    *   **Autenticación**: Registro y login de usuarios gestionados mediante Supabase Auth con tokens JWT verificados en el backend.
    *   **Metadata**: Base de datos relacional para el registro de usuarios, historial de tareas, configuraciones de modelos de IA, y un sistema atómico de créditos para tarificación por generación.
    *   **Notificaciones**: Utiliza Supabase Realtime Subscriptions para notificar instantáneamente al frontend cuando el Worker ha completado una tarea.
*   **Google Cloud Storage (GCS):**
    *   Almacena las imágenes y videos generados en alta resolución en buckets privados y seguros.
    *   Los assets multimedia se sirven al cliente mediante **Signed URLs** temporales de corta duración, previniendo accesos no autorizados.
*   **Google Cloud Tasks (La Cola de Mensajería):**
    *   Actúa como la pieza de encolamiento serverless (equivalente a Redis) que evita la sobrecarga de los servidores de procesamiento.
    *   Permite un control de flujo preciso (Rate Limiting, Retries automáticos) al encolar y despachar las solicitudes de generación de IA hacia el `worker-service`.
*   **Local-First Database (Dexie/IndexedDB en el Navegador):**
    *   La base de datos local del navegador funciona como una capa de persistencia desconectada.
    *   Al crear una tarea, se guarda localmente en Dexie con estado `pending`, permitiendo que la interfaz se actualice de inmediato de forma optimista.
    *   **Caché Offline de Media**: Una vez completada la tarea, el frontend descarga la imagen/video y la almacena localmente como un **Blob** (generando además miniaturas para optimizar el almacenamiento). Esto evita que el cliente tenga que descargar los mismos archivos multimedia cada vez que refresca la página, ahorrando ancho de banda y ofreciendo una carga instantánea.

---

## 🧠 Capacidades y Funcionalidades del Sistema

La plataforma proporciona herramientas completas para la creación y edición multimedia asistida por Inteligencia Artificial:

*   **Generación Multimedia Asíncrona:** Flujo continuo para la creación de imágenes y videos en segundo plano sin interrumpir al usuario.
*   **Edición y Procesamiento Client-Side:** Herramientas para manipular imágenes y recortar videos de forma directa en el navegador.
*   **Sincronización en Tiempo Real:** Actualizaciones instantáneas en la interfaz conforme las tareas progresan en la infraestructura de backend.
*   **Gestión de Consumo:** Sistema integrado de créditos para limitar y controlar el consumo de recursos de computación de cada usuario.

---

## ⚡ Arquitectura Eficiente: Optimización de Recursos y Costes

El pilar fundamental de OceanicLab Creator es su **arquitectura optimizada para minimizar costes de infraestructura, cómputo y transferencia de red (egress/bandwidth)**. Esto se logra a través de las siguientes estrategias de diseño:

### 1. Procesamiento Multimedia en el Cliente (Zero-Cloud-Cost)
Para evitar el mantenimiento de servidores de edición dedicados o el pago de APIs de terceros para manipulación de archivos, las tareas de procesamiento secundario se ejecutan **100% en el navegador del usuario**:
*   **Eliminación de Fondos Local (WASM):** Utiliza `@imgly/background-removal` ejecutando un modelo cuantizado ultraligero (`isnet_quint8` de aprox. 5MB) directamente sobre la CPU del navegador a través de WebAssembly. Esto permite quitar fondos sin enviar la imagen a un backend ni consumir procesamiento de nube.
*   **Edición de Video en el Cliente (FFmpeg.wasm):** El recorte de videos y la extracción de fotogramas (por ejemplo, para extraer el último frame como base para una nueva animación) se realizan de manera local usando **FFmpeg compilado en WebAssembly**. El navegador procesa los archivos binarios directamente, reduciendo a cero el coste de GPU/CPU en la nube para estas tareas.

### 2. Capa Local-First para Reducción de Ancho de Banda y Latencia
Los archivos multimedia generados (especialmente videos) consumen gran cantidad de datos al descargarse repetidamente. La aplicación implementa una capa **local-first** que protege el presupuesto de transferencia de red (Data Egress) de Google Cloud Storage:
*   **Caché Offline en IndexedDB:** Una vez que la generación termina, el frontend descarga el asset una sola vez y guarda el archivo binario completo como un **Blob** en IndexedDB mediante **Dexie.js**. En visitas futuras, la aplicación lee los videos e imágenes desde el almacenamiento del dispositivo, reduciendo a cero las llamadas repetidas a GCS.
*   **Generación y Almacenamiento de Miniaturas:** Se generan miniaturas locales que logran un ahorro de espacio en disco en el navegador de aproximadamente el **95%** en comparación con los archivos originales.
*   **UI Optimista:** Al lanzar una tarea, el cliente la registra de inmediato en local con estado `pending`, permitiendo que el usuario continúe interactuando con la UI sin esperar respuestas de red o enrutamientos de la API.

### 3. Cola Serverless Inteligente con Google Cloud Tasks
En lugar de mantener instancias dedicadas de servidores de mensajería (como Redis o RabbitMQ) encendidas las 24 horas del día (generando un coste fijo constante), el proyecto utiliza **Google Cloud Tasks**:
*   **Pago por Uso Estricto:** Al ser un servicio serverless, GCP solo factura por cada tarea que realmente se encola y despacha.
*   **Protección contra Sobrecargas (Load Leveling):** La cola regula el tráfico hacia el `worker-service` mediante políticas dinámicas de velocidad (*Rate Limiting*) y gestiona reintentos (*Retries*) con backoff exponencial si una llamada al proveedor de IA falla, evitando costes por fallos en cascada.
*   **Desacoplamiento Completo (BFF):** La API responde inmediatamente y se libera, permitiendo procesar cientos de solicitudes simultáneas con un consumo mínimo de memoria RAM y CPU en el servidor público.


---

## 🔄 Ciclo de Vida de una Generación (De Extremo a Extremo)

El flujo de procesamiento aprovecha al máximo el desacoplamiento y el almacenamiento distribuido para ofrecer una respuesta instantánea al usuario final:

1.  **UI Optimista y Persistencia Local:** El usuario solicita una nueva generación. El frontend procesa la entrada, valida los parámetros y crea inmediatamente un registro en la base de datos local **Dexie** con estado `pending`. La interfaz refleja este estado al instante.
2.  **Validación y Encolado Rápido:** El frontend despacha la petición al microservicio público `api-service` con su JWT. La API valida la identidad, descuenta los créditos correspondientes, registra la tarea en Supabase y publica la solicitud de procesamiento en **Google Cloud Tasks**, respondiendo de forma inmediata con el identificador único de la tarea.
3.  **Procesamiento Asíncrono en Worker:** La cola serverless invoca al `worker-service`. Este ejecuta la llamada de larga duración hacia las APIs de Inteligencia Artificial. Al recibir los archivos multimedia generados, los sube directamente al bucket de **Google Cloud Storage** y actualiza el estado de la tarea en la base de datos de Supabase a `COMPLETED`.
4.  **Sincronización en Tiempo Real:** Supabase propaga el cambio de estado de la base de datos al frontend en milisegundos mediante websockets (**Supabase Realtime**). El frontend detecta la actualización y actualiza el registro local en Dexie.
5.  **Descarga en Segundo Plano y Cacheo Blob:** El gestor de descargas en segundo plano detecta la tarea completada, descarga el archivo final y lo inyecta como un **Blob de datos** en IndexedDB. A partir de ese momento, cualquier renderizado del archivo se realiza de forma instantánea a nivel local, sin volver a consumir tráfico ni API Key de GCS.

---

## 🛠️ Estructura de Directorios

```
OceanicLabCreator/ (Monorepo)
├── api-service/       # Microservicio Express público (BFF)
├── worker-service/    # Microservicio Express privado (Procesador AI)
├── shared/            # Código compartido (Types, Helpers, Clientes GCS/Tasks)
├── newFront/          # Frontend SPA (React 19, Vite, Zustand, Dexie)
└── supabase/          # Configuraciones y esquemas de base de datos
```

---

## 🚀 Configuración y Desarrollo Local

### Requisitos Previos

*   Node.js (v18 o superior)
*   [pnpm](https://pnpm.io/)
*   [ngrok](https://ngrok.com/) (para exponer el `worker-service` local a Google Cloud Tasks)

### Paso 1: Instalación

Instala las dependencias en la raíz utilizando pnpm:

```bash
pnpm install
```

### Paso 2: Exponer el Worker localmente

El `worker-service` se ejecuta localmente en el puerto `8081` de manera predeterminada. Para permitir que Google Cloud Tasks enrute llamadas HTTP hacia tu entorno local, ejecuta:

```bash
ngrok http 8081
```

Copia la URL HTTPS generada por ngrok y asígnala a la variable `WORKER_URL` en el archivo de entorno del `api-service`.

### Paso 3: Variables de Entorno

Configura los archivos `.env` basándote en los ejemplos provistos en cada carpeta:
*   `api-service/.env`
*   `worker-service/.env`
*   `newFront/.env.development`

### Paso 4: Ejecución de los Servicios

**Iniciar el backend (API y Worker en paralelo):**

```bash
pnpm run dev
```

**Iniciar el Frontend:**

Accede al directorio del frontend e inicia el servidor de desarrollo de Vite:

```bash
cd newFront
pnpm run dev
```
