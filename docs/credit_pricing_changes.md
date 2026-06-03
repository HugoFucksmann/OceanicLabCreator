# Cambios en la Política de Precios de Créditos

**Fecha:** 30 de octubre de 2025

## Resumen de Cambios

Se han realizado ajustes en la política de precios de los créditos para las suscripciones y las compras de créditos libres, con el objetivo de clarificar el valor y la entrega de créditos.

## Detalles de los Cambios

### 1. Créditos de Suscripción

*   **Costo por Crédito:** Cada crédito incluido en los planes de suscripción ahora tiene un valor de **$0.01 USD**.
*   **Impacto:** Los cálculos de créditos en la interfaz de usuario para los planes de suscripción (`SubscriptionTab.tsx`) se han actualizado para reflejar este valor. Los descuentos en los planes se traducen en una mayor cantidad de créditos entregados, manteniendo el precio del plan sin cambios directos.

### 2. Créditos de Compra Libre (Créditos Adicionales)

*   **Costo por Crédito:** Cada crédito comprado de forma libre (fuera de un plan de suscripción) ahora tiene un valor de **$0.014 USD**.
*   **Impacto:** El cálculo de `creditsPerUsd` en el componente `CreditPackTab.tsx` se ha ajustado a `71.4286` (aproximadamente 1 USD / 0.014 USD por crédito) para reflejar este nuevo costo.

## Archivos Modificados

*   `oceanic-front/src/pages/billingComponents/CreditPackTab.tsx`
*   `oceanic-front/src/pages/billingComponents/SubscriptionTab.tsx`
*   `oceanic-front/src/Router.tsx` (corrección de importación previa)

Estos cambios aseguran una consistencia en la valoración de los créditos y una mayor transparencia para los usuarios.
