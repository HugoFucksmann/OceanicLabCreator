# Arquitectura de Generación de Tareas

Este documento describe la arquitectura estandarizada para crear y enviar tareas de generación al backend. El objetivo es unificar la forma en que el frontend construye los payloads, basándose en la familia del modelo seleccionado en lugar de la herramienta de UI específica.

## Principio Fundamental: Payloads por Familia de Modelos

En lugar de que cada herramienta (ej. "generación de imagen", "edición de video") defina su propia estructura de datos, el frontend construye un payload canónico basado en la **familia del modelo** (`gemini` o `veo`).

Esto desacopla la lógica de la UI de los requisitos específicos de la API del modelo, simplificando el código y mejorando la mantenibilidad.

## Flujo de Ejecución

1.  **UI Component (Página o Contexto)**: Recolecta la entrada del usuario (prompts, imágenes, parámetros).
2.  **Llama al "Task Builder"**: Invoca al hook constructor correspondiente a la familia del modelo (`useGeminiTaskBuilder` o `useVeoTaskBuilder`).
3.  **`use...TaskBuilder.ts`**:
    *   Recibe los datos de la UI.
    *   Construye el objeto `UnifiedTaskPayload` según el formato canónico de la familia.
    *   Llama a `createGenerationTask` para crear el item local que se guardará en Dexie.
    *   Llama al hook `useGeneration` para despachar la tarea.
4.  **`generationFactory.ts`**: La función `createGenerationTask` recibe el objeto `UnifiedTask` y lo transforma en un `LocalLibraryItem`, almacenando el payload completo en `generation_params`.
5.  **`useGeneration.ts`**: Envía el `LocalLibraryItem` al backend para su procesamiento asíncrono.

## Archivos Clave

-   **`src/types/generation.types.ts`**:
    *   **Rol**: **Fuente de Verdad Canónica**. Define las interfaces para `GeminiTaskPayload`, `VeoTaskPayload` y el tipo `UnifiedTask`. Cualquier cambio en la forma en que nos comunicamos con el backend debe reflejarse aquí primero.

-   **`src/hooks/generators/useGeminiTaskBuilder.ts`**:
    *   **Rol**: **Constructor para la Familia Gemini**. Centraliza toda la lógica para crear payloads para modelos tipo `gemini`. Es utilizado por las herramientas de imagen (`text-to-image`, `chat-edit`).

-   **`src/hooks/generators/useVeoTaskBuilder.ts`**:
    *   **Rol**: **Constructor para la Familia VEO**. Centraliza toda la lógica para crear payloads para modelos tipo `veo`. Es utilizado por las herramientas de video (`video-gen`, `video-edit`).

-   **`src/lib/generationFactory.ts`**:
    *   **Rol**: **Fábrica de Items Locales**. Su única responsabilidad es tomar un `UnifiedTask` y convertirlo en el `LocalLibraryItem` que se guardará en la base de datos local (Dexie).

## Estructuras de Payload Canónicas

### 1. Familia `gemini`

Utiliza un sistema flexible de "partes" que pueden ser texto o imágenes.

-   **`tool_id`**: `'text-to-image'` | `'chat-edit'`
-   **`model_id`**: ID del modelo (ej. `gemini-1.5-pro`).
-   **`parts`**: Un array de objetos `GeminiPart`.
    -   `{ type: 'text', data: '...' }` para prompts.
    -   `{ type: 'image', data: 'data:image/...' }` para imágenes. Se usa `referenceType: 'DEFAULT'` para la imagen base en edición y `referenceType: 'RAW'` para imágenes adicionales.
-   **`parameters`**: Objeto con parámetros de generación (`aspect_ratio`, `number_of_images`, etc.).

### 2. Familia `veo`

Utiliza un `provider_payload` más estructurado, reflejando los requisitos de la API subyacente.

-   **`tool_id`**: `'video-gen'` | `'video-edit'`
-   **`model_id`**: ID del modelo (ej. `veo-3.0-fast`).
-   **`provider_payload`**: Un objeto que contiene:
    -   `prompt`, `durationSeconds`, `seed`, etc.
    -   **`input_images`**: Un array opcional de objetos `VeoInputImage`. La clave aquí es el `referenceType` (`'START_FRAME'`, `'END_FRAME'`, `'LAST_FRAME'`, `'STYLE'`, `'ASSET'`) que le dice al backend la intención de cada imagen.

## Conclusión

Esta arquitectura centralizada asegura que el código sea más limpio, predecible y fácil de extender. Para añadir una nueva herramienta, solo se necesita construir uno de los payloads canónicos existentes. Para soportar una nueva familia de modelos, se crea un nuevo "Task Builder" para esa familia.
