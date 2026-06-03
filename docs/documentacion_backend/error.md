# Catálogo Central de Errores

Este documento es la **única fuente de verdad** para todos los códigos de error de la API, facilitando la consulta tanto para el frontend como para el backend.

## Formato de Respuesta

Todas las respuestas de error (`4xx`, `5xx`) siguen esta estructura:

```json
{
  "error_code": "IDENTIFICADOR_UNICO_DEL_ERROR",
  "message": "Mensaje técnico para desarrolladores.",
  "details": { "info": "adicional" }
}
```

## Catálogo de Códigos

| Código HTTP | `error_code`              | Significado para el Frontend                                                              |
| :---------- | :------------------------ | :---------------------------------------------------------------------------------------- |
| `400`       | `VALIDATION_ERROR`        | Error en los datos enviados. Mostrar un mensaje al usuario basado en `details`.           |
| `400`       | `MISSING_PARAMETER`       | Falta un parámetro requerido en la petición.                                              |
| `400`       | `TASK_NOT_COMPLETED`      | Se intentó acceder a un medio antes de que la tarea terminara.                              |
| `401`       | `UNAUTHORIZED`            | El token del usuario ha expirado o es inválido. Se debe pedir que inicie sesión de nuevo. |
| `402`       | `INSUFFICIENT_CREDITS`    | El usuario no tiene créditos. Mostrar un modal para comprar más.                          |
| `403`       | `SUBSCRIPTION_REQUIRED`   | El usuario necesita un plan Pro para esta acción. Mostrar modal de planes.                |
| `404`       | `NOT_FOUND`               | El recurso (ej. tarea, item de pago) no existe.                                           |
| `500`       | `INTERNAL_SERVER_ERROR`   | Error genérico del servidor. Pedir al usuario que reintente más tarde.                    |
| `500`       | `TASK_ENQUEUE_FAILED`     | Error grave al crear la tarea. Informar al usuario que la operación falló.                |
| `502`       | `PROVIDER_ERROR`          | La IA o el proveedor de pagos falló. Pedir al usuario que reintente más tarde.            |