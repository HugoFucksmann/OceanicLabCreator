# Análisis de Precios y Ganancias

Este documento detalla la estructura de precios, la cantidad de créditos y la rentabilidad del sistema bajo escenarios de margen de ganancia específicos.

- **Margen para Planes Predefinidos**: `100%`
- **Margen para Créditos Libres**: `140%`
- **Costo Base por Crédito**: `$0.01 USD`

---

## 1. Planes Mensuales (Margen de Ganancia: 100%)

Con un margen del 100%, el precio de venta de cada crédito para el usuario se calcula de la siguiente manera:

- **Precio de Venta por Crédito**: `$0.01 * (1 + 100 / 100) = $0.02`

A continuación se detalla el desglose para cada plan, incluyendo los descuentos por volumen que ofrecen créditos adicionales.

### Plan Starter - $15 USD/mes
- **Descuento**: 0%
- **Valor Efectivo**: $15.00
- **Créditos Totales**: `$15.00 / $0.02 =` **750 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `750 * $0.01 = $7.50`
- **Ganancia Neta**: `$15.00 - $7.50 = $7.50`
- **Margen Real (s/costo)**: `($7.50 / $7.50) * 100 =` **100.0%**

### Plan Pro - $40 USD/mes
- **Descuento**: 5% de créditos extra
- **Valor Efectivo**: `$40.00 * 1.05 = $42.00`
- **Créditos Totales**: `$42.00 / $0.02 =` **2,100 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `2,100 * $0.01 = $21.00`
- **Ganancia Neta**: `$40.00 - $21.00 = $19.00`
- **Margen Real (s/costo)**: `($19.00 / $21.00) * 100 ≈` **90.5%**

### Plan Creator - $120 USD/mes
- **Descuento**: 10% de créditos extra
- **Valor Efectivo**: `$120.00 * 1.10 = $132.00`
- **Créditos Totales**: `$132.00 / $0.02 =` **6,600 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `6,600 * $0.01 = $66.00`
- **Ganancia Neta**: `$120.00 - $66.00 = $54.00`
- **Margen Real (s/costo)**: `($54.00 / $66.00) * 100 ≈` **81.8%**

### Plan Studio - $260 USD/mes
- **Descuento**: 15% de créditos extra
- **Valor Efectivo**: `$260.00 * 1.15 = $299.00`
- **Créditos Totales**: `$299.00 / $0.02 =` **14,950 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `14,950 * $0.01 = $149.50`
- **Ganancia Neta**: `$260.00 - $149.50 = $110.50`
- **Margen Real (s/costo)**: `($110.50 / $149.50) * 100 ≈` **73.9%**

---

## 2. Planes Anuales (20% de Descuento sobre el Precio)

Los planes anuales ofrecen un 20% de descuento sobre el costo total de 12 meses. Los cálculos de créditos y ganancias se basan en este precio anual con descuento.

### Plan Starter Anual
- **Precio Anual**: `($15 * 12) * 0.80 = $144.00`
- **Descuento**: 0%
- **Valor Efectivo**: `$144.00 * 1.00 = $144.00`
- **Créditos Totales**: `$144.00 / $0.02 =` **7,200 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `7,200 * $0.01 = $72.00`
- **Ganancia Neta Anual**: `$144.00 - $72.00 = $72.00`

### Plan Pro Anual
- **Precio Anual**: `($40 * 12) * 0.80 = $384.00`
- **Descuento**: 5% de créditos extra
- **Valor Efectivo**: `$384.00 * 1.05 = $403.20`
- **Créditos Totales**: `$403.20 / $0.02 =` **20,160 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `20,160 * $0.01 = $201.60`
- **Ganancia Neta Anual**: `$384.00 - $201.60 = $182.40`

### Plan Creator Anual
- **Precio Anual**: `($120 * 12) * 0.80 = $1,152.00`
- **Descuento**: 10% de créditos extra
- **Valor Efectivo**: `$1,152.00 * 1.10 = $1,267.20`
- **Créditos Totales**: `$1,267.20 / $0.02 =` **63,360 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `63,360 * $0.01 = $633.60`
- **Ganancia Neta Anual**: `$1,152.00 - $633.60 = $518.40`

### Plan Studio Anual
- **Precio Anual**: `($260 * 12) * 0.80 = $2,496.00`
- **Descuento**: 15% de créditos extra
- **Valor Efectivo**: `$2,496.00 * 1.15 = $2,870.40`
- **Créditos Totales**: `$2,870.40 / $0.02 =` **143,520 Créditos**

**Desglose Financiero:**
- **Costo de Créditos**: `143,520 * $0.01 = $1,435.20`
- **Ganancia Neta Anual**: `$2,496.00 - $1,435.20 = $1,060.80`

---

## 3. Compra de Créditos Libres (Margen de Ganancia: 140%)

La compra de créditos fuera de un plan tiene un margen de ganancia distinto. Los usuarios con un plan activo (suscriptores) reciben descuentos especiales.

- **Precio de Venta por Crédito (Estándar)**: `$0.01 * (1 + 140 / 100) = $0.024`

### Reglas de Descuento para Suscriptores
- **+5% de créditos extra** en compras superiores a $30 USD.
- **+15% de créditos extra** en compras superiores a $60 USD.

### Simulación de Compra: $50 USD

#### Compra Estándar (Sin Suscripción)
- **Créditos Totales**: `$50.00 / $0.024 ≈` **2,083 Créditos**

**Desglose Financiero:**
- **Ingreso**: `$50.00`
- **Costo de Créditos**: `2,083 * $0.01 = $20.83`
- **Ganancia Neta**: `$50.00 - $20.83 = $29.17`

#### Compra para Suscriptores
- **Descuento Aplicable**: 5% (por ser mayor a $30)
- **Valor Efectivo**: `$50.00 * 1.05 = $52.50`
- **Créditos Totales**: `$52.50 / $0.024 ≈` **2,187 Créditos**

**Desglose Financiero:**
- **Ingreso**: `$50.00`
- **Costo de Créditos**: `2,187 * $0.01 = $21.87`
- **Ganancia Neta**: `$50.00 - $21.87 = $28.13`