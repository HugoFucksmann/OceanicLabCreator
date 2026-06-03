# Guía Técnica de Backend: API de Google AI para Video e Imágenes

Este documento contiene la información técnica esencial para integrar los servicios de generación de video (Veo) e imágenes (Gemini/Imagen) de Google AI en un backend.

## 1. Generación de Videos (Veo)

La generación de video es un proceso **asíncrono** que produce videos de **8 segundos de duración** con **audio nativo incluido siempre**.

### Características Clave de Veo 3

- **Audio Nativo**: Veo 3 genera audio automáticamente basado en el prompt. No se puede desactivar.
- **Duración Fija**: Todos los videos generados duran exactamente 8 segundos.
- **Latencia**: El proceso de generación toma entre **11 segundos y 6 minutos**.
- **Audio en el Prompt**: Usa comillas para diálogos ("Hola mundo"), describe efectos de sonido (pasos en la hierba, música de jazz).

### Flujo de Trabajo Obligatorio

1.  **Iniciar Tarea**: Llama a `ai.models.generateVideos`. La API responde de inmediato con un objeto `operation` que contiene un `operation.name`. Debes almacenar este `name`.
2.  **Consultar Estado (Polling)**: Periódicamente, llama a `ai.operations.getVideosOperation({ operation })` para obtener el estado actualizado.
3.  **Verificar Finalización**: Continúa el sondeo hasta que `operation.done` sea `true`.
4.  **Descargar Recurso**: Si la operación fue exitosa, el video estará en `operation.response`. Usa `ai.files.download` para guardarlo. **Los videos se eliminan del servidor de Google después de 2 días.**

### Código de Implementación (Node.js)

```javascript
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: "YOUR_API_KEY" });

async function generateAndPollVideo(model, prompt, config, image = null) {
  // 1. Iniciar la tarea
  let operation = await ai.models.generateVideos({
    model,
    prompt,
    config,
    image, // Será null para text-to-video
  });

  console.log("Video generation started. Operation Name:", operation.name);

  // 2 y 3. Bucle de sondeo
  while (!operation.done) {
    await new Promise((resolve) => setTimeout(resolve, 10000)); // Esperar 10s
    operation = await ai.operations.getVideosOperation({ operation });
    console.log("Polling status...");
  }

  // 4. Descargar el video
  if (operation.response?.generatedVideos) {
    const videoFile = operation.response.generatedVideos[0].video;
    const downloadPath = `${operation.name.split('/').pop()}.mp4`;
    await ai.files.download({ file: videoFile, downloadPath });
    console.log(`Video saved to ${downloadPath}`);
    return downloadPath;
  } else {
    console.error("Video generation failed or returned no result.");
    throw new Error("Video generation failed.");
  }
}

// generate images con imagen
import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";

async function main() {

  const ai = new GoogleGenAI({});

  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: 'Robot holding a red skateboard',
    config: {
      numberOfImages: 4,
    },
  });

  let idx = 1;
  for (const generatedImage of response.generatedImages) {
    let imgBytes = generatedImage.image.imageBytes;
    const buffer = Buffer.from(imgBytes, "base64");
    fs.writeFileSync(`imagen-${idx}.png`, buffer);
    idx++;
  }
}

// Generación de imágenes con gemini (texto a imagen)


import { GoogleGenAI, Modality } from "@google/genai";
import * as fs from "node:fs";

async function main() {

  const ai = new GoogleGenAI({});

  const prompt =
    "Create a picture of a nano banana dish in a fancy restaurant with a Gemini theme";

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image-preview",
    contents: prompt,
  });
  for (const part of response.candidates[0].content.parts) {
    if (part.text) {
      console.log(part.text);
    } else if (part.inlineData) {
      const imageData = part.inlineData.data;
      const buffer = Buffer.from(imageData, "base64");
      fs.writeFileSync("gemini-native-image.png", buffer);
      console.log("Image saved as gemini-native-image.png");
    }
  }
}


// Edición de imágenes (de texto y de imagen a imagen)

import { GoogleGenAI, Modality } from "@google/genai";
import * as fs from "node:fs";

async function main() {

  const ai = new GoogleGenAI({});

  const imagePath = "path/to/cat_image.png";
  const imageData = fs.readFileSync(imagePath);
  const base64Image = imageData.toString("base64");

  const prompt = [
    { text: "Create a picture of my cat eating a nano-banana in a" +
            "fancy restaurant under the Gemini constellation" },
    {
      inlineData: {
        mimeType: "image/png",
        data: base64Image,
      },
    },
  ];

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image-preview",
    contents: prompt,
  });
  for (const part of response.candidates[0].content.parts) {
    if (part.text) {
      console.log(part.text);
    } else if (part.inlineData) {
      const imageData = part.inlineData.data;
      const buffer = Buffer.from(imageData, "base64");
      fs.writeFileSync("gemini-native-image.png", buffer);
      console.log("Image saved as gemini-native-image.png");
    }
  }
}

```

### Parámetros de la API (Veo)

| Parámetro | Tipo | Descripción | Valores de Ejemplo |
| :--- | :--- | :--- | :--- |
| `model` | `string` | Identificador del modelo a usar. | `veo-3.0-generate-001`, `veo-3.0-fast-generate-001` |
| `prompt` | `string` | Descripción de texto del video. Incluye descripciones de audio. | `"An astronaut riding a horse on Mars. 'This is amazing!' he shouts with excitement."` |
| `config.negativePrompt` | `string` | Elementos a excluir. | `"blurry, low quality, watermark"` |
| `config.aspectRatio` | `string` | Relación de aspecto del video. | `"16:9"`, `"9:16"` |
| `config.resolution` | `string` | (Solo Veo 3) Resolución. **"1080p" solo disponible con "16:9"**. | `"720p"`, `"1080p"` |
| `config.personGeneration` | `string` | Control de generación de personas. **Texto-a-Video**: `"allow_all"`. **Imagen-a-Video**: `"allow_adult"`, `"dont_allow"` | `"allow_all"`, `"allow_adult"`, `"dont_allow"` |
| `config.seed` | `number` | Semilla para mejorar el determinismo (opcional). | `12345` |
| `image` | `object` | Imagen inicial para animar. | `{ imageBytes: Buffer, mimeType: "image/png" }` |

---

## 2. Generación de Imágenes

Existen tres familias de modelos para imágenes: Gemini, Imagen 4 e Imagen 3.

### A. Gemini (Nativo y Flexible)

**Ideal para**: Edición conversacional, composición de imágenes, transferencia de estilo y flexibilidad multimodal.
**Endpoint**: `ai.models.generateContent`

#### Modelos
- `gemini-2.5-flash-image-preview`
- `gemini-2.0-flash-image-preview`

#### Código de Implementación (Texto a Imagen)

```javascript
const response = await ai.models.generateContent({
  model: "gemini-2.5-flash-image-preview",
  contents: "A kawaii-style sticker of a happy red panda, white background.",
});
```

### B. Imagen 4 (Especializado y de Alta Calidad)

**Ideal para**: Máxima calidad fotorrealista, logos, generación de texto en imágenes y control preciso de resolución.
**Endpoint**: `ai.models.generateImages`

#### Modelos
- `imagen-4.0-ultra-generate-001` (Máxima Calidad)
- `imagen-4.0-generate-001` (Estándar)
- `imagen-4.0-fast-generate-001` (Rápido)

#### Código de Implementación

```javascript
const response = await ai.models.generateImages({
  model: 'imagen-4.0-generate-001',
  prompt: 'A minimalist logo for a software company. Include the text "Silo".',
  config: {
    numberOfImages: 1,
    aspectRatio: "1:1",
    personGeneration: "dont_allow",
    sampleImageSize: "2K",
  },
});
```

### C. Imagen 3 (Capacidades Avanzadas de Edición)

**Ideal para**: Edición compleja con imágenes de referencia (máscaras, control de estructura, estilo, sujeto).
**Endpoint**: `ai.models.generateImages` (mismo que Imagen 4)

#### Modelos
- `imagen-3.0-capability-001` (Máxima capacidad de edición)
- `imagen-3.0-generate-002` (Estándar)
- `imagen-3.0-fast-generate-001` (Rápido)

#### Parámetros Clave de Imagen 3

La familia Imagen 3 introduce parámetros avanzados para trabajar con imágenes de referencia.

- **`language`**: Permite especificar el idioma del prompt (`'en'`, `'es'`, `'auto'`, etc.).
- **`referenceImage`**: Un objeto que contiene la imagen de referencia y su tipo.
- **`referenceType`**: Define el propósito de la imagen de referencia.
  - `RAW`: Imagen base para edición.
  - `MASK`: Para enmascarar áreas de la imagen. Permite configurar `maskMode`.
  - `CONTROL`: Para guiar la estructura (ej. con un mapa de bordes o un garabato). Permite configurar `controlType`.
  - `SUBJECT`: Para definir un sujeto (persona, animal, producto) y reutilizarlo.
  - `STYLE`: Para transferir el estilo de una imagen a la generación.

#### Ejemplo de Uso (Conceptual)

```javascript
// Edición con máscara usando Imagen 3
const response = await ai.models.generateImages({
  model: 'imagen-3.0-capability-001',
  prompt: 'A person wearing a [1] style hat.',
  referenceImage: {
    referenceId: 1,
    referenceType: 'STYLE',
    referenceImage: { bytesBase64Encoded: '...' }
  },
  config: {
    // ... otros parámetros como aspectRatio
  }
});
```

---

## 3. Consideraciones Críticas para el Backend

### Gestión de Recursos y Tiempo

-   **Retención de Archivos (Veo)**: Los videos generados **expiran en 2 días**. El backend es responsable de descargarlos y almacenarlos permanentemente (ej. en un bucket S3/GCS) inmediatamente después de una generación exitosa.
-   **Asincronía (Veo)**: El flujo de sondeo (polling) es **obligatorio**. El backend debe gestionar el estado de los trabajos de video, almacenando el `operation.name` y consultando su estado hasta la finalización.
-   **Timeouts**: Configura timeouts apropiados para Veo considerando la **latencia de 11 segundos a 6 minutos**. Implementa un sistema de reintentos para manejar timeouts de red.

### Limitaciones Técnicas

-   **Codificación de Imágenes**: Para la edición de imágenes con Gemini o Imagen 3, las imágenes de entrada deben ser codificadas en **Base64**.
-   **Límite de Imágenes (Gemini)**: Funciona mejor con **hasta 3 imágenes de entrada**.
-   **Límite de Tokens (Imagen 4)**: Los prompts para la API de Imagen 4 tienen un límite estricto de **480 tokens**.

### Restricciones Regionales y de Seguridad

-   **Restricciones Regionales**: El parámetro `personGeneration` tiene limitaciones en la UE, Reino Unido, Suiza y MENA. Asegúrate de cumplir con las políticas si tu servicio opera en estas regiones.
-   **Marcas de Agua**: Todo el contenido generado (video e imágenes) incluye una marca de agua SynthID. Esto no se puede desactivar.
-   **Filtros de Seguridad**: Los filtros pueden bloquear contenido tanto en texto como en audio. Los fallos por seguridad no se cobran.
