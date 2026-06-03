# Documentación técnica - API Veo 3.1 (Gemini)

## 1. Endpoint principal

**POST** `https://generativelanguage.googleapis.com/v1beta/models/generateVideos`

### Descripción

Permite generar, extender o interpolar videos con el modelo **Veo 3.1** de la API de Gemini.

---

## 2. Estructura de la petición

### Campos de nivel superior

| Parámetro | Tipo   | Descripción                 | Requerido |
| --------- | ------ | --------------------------- | --------- |
| `model`   | string | Modelo a utilizar           | Sí        |
| `prompt`  | string | Descripción del video       | Sí        |
| `config`  | object | Configuración de generación | No        |

### Objeto `config`

```json
{
  "aspectRatio": "16:9",
  "durationSeconds": "8",
  "resolution": "1080p",
  "negativePrompt": "cartoon, low quality",
  "referenceImages": [
    {
      "image": { "mimeType": "image/png", "data": "..." },
      "referenceType": "asset"
    }
  ],
  "lastFrame": { "mimeType": "image/png", "data": "..." },
  "video": { "mimeType": "video/mp4", "data": "..." },
  "personGeneration": "allow_adult",
  "seed": 12345,
  "number_of_videos": 1
}
```

**Nota importante sobre audio:** Veo 3.1 genera audio **nativamente y de forma automática** (diálogo, efectos de sonido, música sincronizada). No existe un parámetro `audioEnabled` en la API oficial.

---

## 3. Parámetros de configuración

| Parámetro          | Tipo                                 | Descripción                                  | Modelos compatibles | Restricciones adicionales                                |
| ------------------ | ------------------------------------ | -------------------------------------------- | ------------------- | -------------------------------------------------------- |
| `aspectRatio`      | string                               | "16:9" (default) o "9:16"                    | Todos               | Con `referenceImages` solo "16:9"                        |
| `resolution`       | string                               | "720p" (default), "1080p" (solo 8 s)         | Veo 3.1             | Extensión solo admite 720p                               |
| `durationSeconds`  | string                               | "4", "6", "8" según el tipo de generación    | Todos               | DEBE ser "8" con extensión/interpolación/referenceImages |
| `negativePrompt`   | string                               | Indica lo que no debe aparecer en el video   | Todos               | -                                                        |
| `image`            | objeto Image                         | Imagen inicial para animar                   | Todos               | Requerido para interpolación                             |
| `lastFrame`        | objeto Image                         | Imagen final (solo con interpolación)        | Todos               | Requiere `image` también                                 |
| `referenceImages`  | array<VideoGenerationReferenceImage> | Hasta tres imágenes de referencia            | Solo Veo 3.1        | Solo "16:9" y "8" segundos                               |
| `video`            | objeto Video                         | Video base para extensión                    | Solo Veo 3.1        | Máx 141s, solo videos de Veo                             |
| `personGeneration` | string                               | `allow_all`, `allow_adult`, `dont_allow`     | Ver tabla abajo     | Varía según tipo de generación                           |
| `seed`             | number                               | Mejora leve el determinismo (opcional)       | Veo 3               | -                                                        |
| `number_of_videos` | number                               | Cantidad de variantes a generar (default: 1) | Todos               | -                                                        |

### Restricciones de `personGeneration` por tipo

| Tipo de generación    | Veo 3.1 / 3.1 Fast | Veo 3 / 3 Fast | Veo 2                                    |
| --------------------- | ------------------ | -------------- | ---------------------------------------- |
| Texto a video         | `allow_all`        | `allow_all`    | `allow_all`, `allow_adult`, `dont_allow` |
| Extensión             | `allow_all`        | N/A            | N/A                                      |
| Imagen a video        | `allow_adult`      | `allow_adult`  | `allow_adult`, `dont_allow`              |
| Interpolación         | `allow_adult`      | `allow_adult`  | `allow_adult`, `dont_allow`              |
| Con `referenceImages` | `allow_adult`      | N/A            | N/A                                      |

---

## 4. Objeto `VideoGenerationReferenceImage`

Estructura para imágenes de referencia (máximo 3):

**JavaScript:**

```javascript
{
  image: imageBytes, // Bytes de imagen o asset ID
  referenceType: "asset" // o "inline"
}
```

**Python:**

```python
types.VideoGenerationReferenceImage(
  image=image_object,
  reference_type="asset"
)
```

**REST API (Vertex AI):**

```json
"referenceImages": [
  {
    "image": {
      "bytesBase64Encoded": "BASE64_STRING",
      "mimeType": "image/png"
    },
    "referenceType": "asset"
  }
]
```

### Valores de `referenceType`

- `"asset"` → Imagen subida previamente a la API
- `"inline"` → Imagen enviada directamente en base64

**Restricciones:**

- Solo disponible en Veo 3.1
- Requiere `durationSeconds: "8"`
- Solo soporta `aspectRatio: "16:9"`
- `personGeneration` debe ser `"allow_adult"`

---

## 5. Configuración de modelos disponibles

| Modelo                     | Descripción                                                |
| -------------------------- | ---------------------------------------------------------- |
| `veo-3.1-generate-preview` | Modelo estándar para generación, interpolación y extensión |
| `veo-3.1-fast`             | Versión optimizada con menor latencia                      |
| `veo-3-generate-preview`   | Modelo de generación previo a 3.1                          |
| `veo-3-fast`               | Versión rápida del modelo Veo 3                            |
| `veo-2`                    | Versión anterior con menor fidelidad visual                |

---

## 6. Extensión de video

**Importante:** Para extensión, el video **DEBE estar en Google Cloud Storage**. La API no acepta videos en base64 para esta funcionalidad.

- Solo admite videos generados por Veo.
- Duración máxima del video original: **141 s**.
- Duración máxima combinada (video extendido): **148 s**.
- Relación de aspecto: **16:9 o 9:16**.
- Resolución admitida: **720p**.

**Estructura del parámetro `video`:**

```json
"video": {
  "gcsUri": "gs://bucket-name/path/to/video.mp4",
  "mimeType": "video/mp4"
}
```

### Flujo recomendado de upload

**Opción A - Upload directo con Signed URLs (recomendado):**

1. Frontend solicita URL firmada al backend
2. Frontend sube el video directo a GCS usando la URL
3. Backend llama a Veo API con el `gcsUri`

**Opción B - Upload via backend:**

1. Frontend envía video al backend
2. Backend sube a GCS y llama a Veo API

**Nota:** El SDK de JavaScript/Python (`ai.models.generateVideos()`) puede manejar automáticamente la subida a Cloud Storage si proporcionas el objeto video local.

---

## 7. Limitaciones generales

- Solo se permite **extender** videos creados por Veo.
- No se pueden usar videos externos.
- Las imágenes de referencia son válidas únicamente en Veo 3.1.
- Duración máxima de generación: **8 segundos**.

---

## 8. Guía para redacción de prompts

### Elementos clave

1. **Asunto:** Objeto o sujeto principal (persona, animal, paisaje, etc.).
2. **Acción:** Lo que realiza el sujeto.
3. **Estilo:** Estilo cinematográfico o artístico (ciencia ficción, terror, animación, etc.).
4. **Posicionamiento de cámara (opcional):** Plano o ángulo deseado.
5. **Composición (opcional):** Tipo de encuadre (plano general, primer plano, etc.).
6. **Efectos de lente (opcional):** Ej. enfoque profundo, lente gran angular.
7. **Ambiente (opcional):** Colores, iluminación o clima visual.

### Recomendaciones

- Ser descriptivo y específico.
- Añadir detalles visuales o faciales si corresponde.
- Evitar instrucciones ambiguas o abiertas.

---

## 9. Audio en prompts

- Se permite especificar **diálogo**, **efectos de sonido (SFX)** y **ruido ambiental**.
- Formatos recomendados:
  - **Diálogo:** Usar comillas para el discurso.
  - **SFX:** Describir explícitamente el sonido.
  - **Ruido ambiental:** Indicar el entorno auditivo general.

---

## 10. Filtros de seguridad

- Veo aplica filtros automáticos de seguridad en Gemini.
- Se bloquean solicitudes con contenido violento, explícito o que infrinja los lineamientos.
- Control mediante `safetyFilterLevel`: `"none"`, `"block_some"`, `"block_most"`.

---

## 11. Manejo de operaciones asíncronas

### Inicio de operación

La generación devuelve una operación de larga duración:

**JavaScript:**

```javascript
let operation = await ai.models.generateVideos({
  model: "veo-3.1-generate-preview",
  prompt: "A majestic lion in the savannah",
});
```

### Polling del estado

```javascript
while (!operation.done) {
  console.log("Waiting for video generation to complete...");
  await new Promise((resolve) => setTimeout(resolve, 10000));

  // Actualizar estado de la operación
  operation = await ai.operations.getVideosOperation({
    operation: operation,
  });
}
```

**Alternativa con nombre de operación:**

```javascript
operation = await ai.operations.getVideosOperation({
  operation: { name: "operations/abc123" },
});
```

### Respuesta completa

```json
{
  "name": "operations/abc123",
  "done": true,
  "response": {
    "generatedVideos": [
      {
        "video": "files/xyz987",
        "metadata": {
          "duration": "8s",
          "resolution": "1080p"
        }
      }
    ]
  }
}
```

---

## 12. Descarga de archivos

**GET** `https://generativelanguage.googleapis.com/v1beta/files/{fileId}:download`

### Respuesta

- **Content-Type:** `video/mp4`
- **Content-Disposition:** `attachment; filename="video.mp4"`

---

## 13. Resumen técnico para backend

**Requerido:**

- Endpoint: `POST /v1beta/models/generateVideos`
- Autenticación: token Gemini API
- Polling: `GET /v1beta/operations/{operationId}`
- Descarga: `GET /v1beta/files/{fileId}:download`

**Campos mínimos:**

```json
{
  "model": "veo-3.1-generate-preview",
  "prompt": "A serene ocean sunset with gentle waves",
  "config": {
    "aspectRatio": "16:9",
    "resolution": "720p",
    "durationSeconds": "8"
  }
}
```

---

## 14. Control de versiones y futuras extensiones

- Se espera compatibilidad futura con modelos Veo 4 y 4 Fast.
- Nuevos parámetros incluirán control de cámara avanzado y audio multicanal.
