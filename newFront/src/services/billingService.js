/**
 * Costos de generación por modelo (en créditos).
 */
export const MODEL_COSTS = {
    'Imágenes Fast': 8,
    'Imágenes Estándar': 12,
    'Imágenes Turbo': 16,
    'Video Fast': 30,
    'Video Turbo': 65,
};

/**
 * Créditos por USD (configuración global).
 * TODO: Obtener desde config de Supabase.
 */
export const CREDITS_PER_USD = 71.4286;

/**
 * Calcula los créditos de un plan con bonos incluidos.
 * @param {Object} plan - Plan de suscripción
 * @param {string} billingCycle - 'yearly' o 'monthly'
 * @param {number} planIndex - Índice del plan (para calcular bonos)
 * @returns {Object} - { baseCredits, bonusCredits, totalCredits, discountPercent }
 */
export const calculatePlanCredits = (plan, billingCycle, planIndex) => {
    const isYearly = billingCycle === 'yearly';
    const price = isYearly ? (plan.price_annually ?? plan.price_yearly ?? 0) : (plan.price_monthly ?? 0);
    const baseCredits = Math.floor(price / 0.01);

    let discountPercent = 0;
    if (isYearly && planIndex > 0) {
        discountPercent = 20;
    } else if (!isYearly) {
        if (planIndex === 1) discountPercent = 5;
        else if (planIndex === 2) discountPercent = 10;
        else if (planIndex === 3) discountPercent = 20;
    }

    const bonusCredits = Math.floor(baseCredits * (discountPercent / 100));
    const totalCredits = baseCredits + bonusCredits;

    return { baseCredits, bonusCredits, totalCredits, discountPercent };
};

/**
 * Calcula cuántas generaciones se pueden hacer con ciertos créditos.
 * @param {number} credits - Cantidad de créditos
 * @param {number} modelCost - Costo del modelo en créditos
 * @returns {number} - Cantidad de generaciones
 */
export const calculateGenerations = (credits, modelCost) => {
    return Math.floor(credits / modelCost);
};

/**
 * Calcula los créditos de una compra única.
 * @param {number} amount - Monto en USD
 * @param {number} creditsPerUsd - Créditos por USD
 * @returns {number} - Cantidad de créditos
 */
export const calculatePurchaseCredits = (amount, creditsPerUsd = CREDITS_PER_USD) => {
    return Math.floor(amount * creditsPerUsd);
};

/**
 * Valida el payload de checkout.
 * @param {Object} payload - Datos del checkout
 * @returns {boolean} - true si es válido
 * @throws {Error} - Si hay errores de validación
 */
export const validateCheckoutPayload = (payload) => {
    if (!payload.provider) {
        throw new Error('Provider is required');
    }

    if (payload.type === 'plan') {
        if (!payload.planId) {
            throw new Error('Plan ID is required for subscription');
        }
        if (!payload.billingCycle || !['monthly', 'yearly'].includes(payload.billingCycle)) {
            throw new Error('Valid billing cycle is required (monthly or yearly)');
        }
    } else if (payload.type === 'pack') {
        if (!payload.packId) {
            throw new Error('Pack ID is required for one-time purchase');
        }
    } else {
        throw new Error('Invalid checkout type');
    }

    return true;
};

/**
 * Formatea un precio en USD.
 * @param {number} price - Precio
 * @returns {string} - Precio formateado
 */
export const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
};

/**
 * Formatea una cantidad de créditos.
 * @param {number} credits - Cantidad de créditos
 * @returns {string} - Créditos formateados
 */
export const formatCredits = (credits) => {
    return credits.toLocaleString();
};
