# Configuración del Sistema: Planes, Modelos y Almacenamiento

Este documento es la fuente de verdad sobre la configuración de monetización y costos del sistema, basado en los datos actuales de la base de datos.

---

## 1. Planes de Suscripción

Los siguientes planes están definidos en la tabla `public.plans`. Estos son los paquetes recurrentes que los usuarios pueden contratar.

| ID del Plan (`id`) | Nombre (`name`) | Precio Mensual | Precio Anual | Créditos (Mes) | Créditos (Año) | Almacenamiento (GB) | Límite de Generaciones Concurrentes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `plan_starter` | Starter | $15 | $144 | 750 | 7,200 | 5 | 1 |
| `plan_pro` | Pro | $40 | $384 | 2,100 | 20,160 | 10 | 3 |
| `plan_creator` | Creator | $120 | $1152 | 6,600 | 63,360 | 20 | 5 |
| `plan_studio` | Studio | $260 | $2496 | 14,950 | 143,520 | 50 | 10 |

---

## 2. Costos de Modelos de IA

Estos son los costos en **créditos** por cada operación de generación. Están definidos en la tabla `public.model_costs`.

| ID del Modelo (`model_id`) | Costo en Créditos (`cost`) | Proveedor (`provider`) |
| :--- | :--- | :--- |
| `imagen-4` | 50 | google |
| `gemini-2.5-flash` | 40 | google |
| `veo-2` | 200 | google |
| `veo-3` | 350 | google |
| `imagen-3` | 25 | google |
| `gemini-2.0-flash` | 0 | google |

---

## 3. Paquetes de Almacenamiento (Por Comprar)

La tabla `public.storage_packs` existe para permitir a los usuarios comprar almacenamiento adicional de forma única.

**ESTADO ACTUAL: NO IMPLEMENTADO**

La tabla está actualmente **vacía**. No hay paquetes de almacenamiento definidos para la venta.

### Estructura Sugerida y Datos Necesarios

Para implementar esta funcionalidad, se necesita poblar la tabla. A continuación se muestra una estructura de ejemplo:

| Nombre (`name`) | Precio (`price`) | Cantidad de Almacenamiento (GB) (`storage_gb_amount`) |
| :--- | :--- | :--- |
| Paquete Básico 50GB | $4.99 | 50 |
| Paquete Estándar 200GB | $9.99 | 200 |
| Paquete Premium 1TB | $19.99 | 1024 |

**Para proceder, necesito que me confirmes los paquetes de almacenamiento que quieres ofrecer (nombre, precio y cantidad en GB).**
