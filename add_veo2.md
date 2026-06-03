# Backend API Guide: veo-2.0-generate-exp

## Endpoints Base

```
POST https://us-central1-aiplatform.googleapis.com/v1/projects/PROJECT_ID/locations/us-central1/publishers/google/models/veo-2.0-generate-exp:predictLongRunning
POST https://us-central1-aiplatform.googleapis.com/v1/projects/PROJECT_ID/locations/us-central1/publishers/google/models/veo-2.0-generate-exp:fetchPredictOperation
```

**⚠️ NOTA:** Para imágenes de referencia, usar el endpoint **`veo-2.0-generate-001`** (no `-exp`)

## Headers
```json
{
  "Authorization": "Bearer ACCESS_TOKEN",
  "Content-Type": "application/json; charset=utf-8"
}
```

## 1. Texto a Video

```json
{
  "instances": [
    {
      "prompt": "A serene lake at sunset"
    }
  ],
  "parameters": {
    "durationSeconds": 8,
    "aspectRatio": "16:9",
    "sampleCount": 1,
    "storageUri": "gs://bucket/output/"
  }
}
```

## 2. Imagen a Video

```json
{
  "instances": [
    {
      "prompt": "Camera slowly zooms out",
      "image": {
        "bytesBase64Encoded": "BASE64_IMAGE_DATA",
        "mimeType": "image/jpeg"
      }
    }
  ],
  "parameters": {
    "durationSeconds": 8,
    "storageUri": "gs://bucket/output/"
  }
}
```

## 3. Video con Imágenes de Referencia

**⚠️ USAR ENDPOINT:** `veo-2.0-generate-001` (no `-exp`)

### Asset Reference (preservar sujeto/objeto)
```json
{
  "instances": [
    {
      "prompt": "Person walking in a garden",
      "referenceImages": [
        {
          "image": {
            "bytesBase64Encoded": "BASE64_IMAGE_1",
            "mimeType": "image/jpeg"
          },
          "referenceType": "asset"
        },
        {
          "image": {
            "bytesBase64Encoded": "BASE64_IMAGE_2",
            "mimeType": "image/jpeg"
          },
          "referenceType": "asset"
        }
      ]
    }
  ],
  "parameters": {
    "durationSeconds": 8,
    "storageUri": "gs://bucket/output/"
  }
}
```

### Style Reference (aplicar estilo artístico)
```json
{
  "instances": [
    {
      "prompt": "Mountain landscape at dawn",
      "referenceImages": [
        {
          "image": {
            "bytesBase64Encoded": "BASE64_STYLE_IMAGE",
            "mimeType": "image/png"
          },
          "referenceType": "style"
        }
      ]
    }
  ],
  "parameters": {
    "durationSeconds": 8,
    "storageUri": "gs://bucket/output/"
  }
}
```

## Parámetros

| Campo | Tipo | Valores | Descripción |
|-------|------|---------|-------------|
| `durationSeconds` | int | 5-8 | Duración del video |
| `aspectRatio` | string | "16:9", "9:16" | Ratio de aspecto |
| `sampleCount` | int | 1-4 | Número de videos |
| `storageUri` | string | gs://bucket/path/ | Ubicación almacenamiento |
| `seed` | int | 0-4294967295 | Para consistencia |
| `negativePrompt` | string | - | Elementos a evitar |
| `personGeneration` | string | "allow_adult", "disallow" | Control personas |

## Imágenes de Referencia

**⚠️ IMPORTANTE:** Las imágenes de referencia NO están soportadas en `veo-2.0-generate-exp`. Usar `veo-2.0-generate-001`.

### Tipos soportados:
- **asset**: Preserva sujeto/objeto (hasta 3 imágenes)
- **style**: Aplica estilo artístico (1 imagen)

### Formatos:
- MIME: `image/jpeg`, `image/png`
- Codificación: Base64
- Tamaño máximo: 20 MB

## Respuestas

### Inicial (operación iniciada):
```json
{
  "name": "projects/PROJECT_ID/locations/us-central1/publishers/google/models/veo-2.0-generate-exp/operations/OPERATION_ID"
}
```

### Estado completado:
```json
{
  "name": "projects/.../operations/OPERATION_ID",
  "done": true,
  "response": {
    "@type": "type.googleapis.com/cloud.ai.large_models.vision.GenerateVideoResponse",
    "raiMediaFilteredCount": 0,
    "videos": [
      {
        "gcsUri": "gs://bucket/output/sample_0.mp4",
        "mimeType": "video/mp4"
      }
    ]
  }
}
```

## Consultar Estado de Operación

```json
{
  "operationName": "projects/PROJECT_ID/locations/us-central1/publishers/google/models/veo-2.0-generate-exp/operations/OPERATION_ID"
}
```

## Límites

- **20 requests/minuto** por proyecto
- **Máximo 4 videos** por request
- **720p, 24 FPS** únicamente
- **5-8 segundos** de duración

## Autenticación

```bash
# Obtener token
gcloud auth print-access-token
```

## Ejemplo Python

```python
import requests
import base64
import json

def generate_video_with_reference(project_id, prompt, image_path, ref_type="asset"):
    # Leer y codificar imagen
    with open(image_path, "rb") as f:
        image_data = base64.b64encode(f.read()).decode()
    
    url = f"https://us-central1-aiplatform.googleapis.com/v1/projects/{project_id}/locations/us-central1/publishers/google/models/veo-2.0-generate-exp:predictLongRunning"
    
    headers = {
        "Authorization": f"Bearer {get_access_token()}",
        "Content-Type": "application/json; charset=utf-8"
    }
    
    payload = {
        "instances": [{
            "prompt": prompt,
            "referenceImages": [{
                "image": {
                    "bytesBase64Encoded": image_data,
                    "mimeType": "image/jpeg"
                },
                "referenceType": ref_type
            }]
        }],
        "parameters": {
            "durationSeconds": 8,
            "storageUri": "gs://my-bucket/output/"
        }
    }
    
    response = requests.post(url, headers=headers, json=payload)
    return response.json()

def check_status(project_id, operation_name):
    url = f"https://us-central1-aiplatform.googleapis.com/v1/projects/{project_id}/locations/us-central1/publishers/google/models/veo-2.0-generate-exp:fetchPredictOperation"
    
    headers = {
        "Authorization": f"Bearer {get_access_token()}",
        "Content-Type": "application/json; charset=utf-8"
    }
    
    payload = {"operationName": operation_name}
    response = requests.post(url, headers=headers, json=payload)
    return response.json()
```