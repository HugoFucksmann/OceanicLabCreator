/**
 * Hook para cálculos de créditos y bonificaciones de planes.
 */
export const useCreditCalculations = () => {
  /**
   * Calcula los créditos de un plan basado en precio y ciclo de facturación.
   * @param {Object} plan - El plan de suscripción
   * @param {'monthly'|'yearly'} billingCycle - Ciclo de facturación
   * @param {number} planIndex - Índice del plan (para calcular bonus)
   * @returns {Object} Objeto con baseCredits, bonusCredits, totalCredits, discountPercent
   */
  const calculatePlanCredits = (plan, billingCycle, planIndex) => {
    const isYearly = billingCycle === 'yearly';
    
    // Créditos base según el plan y ciclo
    const baseCredits = isYearly 
      ? plan.credits_annually 
      : plan.credits_monthly;

    // Cálculo de descuento por bonificación
    let discountPercent = 0;
    
    if (isYearly && planIndex > 0) {
      // Planes anuales tienen 20% bonus (excepto el primer plan)
      discountPercent = 20;
    } else if (!isYearly) {
      // Planes mensuales tienen bonus escalonado
      if (planIndex === 1) discountPercent = 5;
      else if (planIndex === 2) discountPercent = 10;
      else if (planIndex === 3) discountPercent = 20;
    }

    const bonusCredits = Math.floor(baseCredits * (discountPercent / 100));
    const totalCredits = baseCredits + bonusCredits;

    return {
      baseCredits,
      bonusCredits,
      totalCredits,
      discountPercent,
    };
  };

  /**
   * Calcula cuántas generaciones se pueden hacer con X créditos.
   * @param {number} credits - Cantidad de créditos
   * @param {number} costPerUnit - Costo por generación
   * @returns {number} Cantidad de generaciones posibles
   */
  const calculateGenerations = (credits, costPerUnit) => {
    return Math.floor(credits / costPerUnit);
  };

  /**
   * Calcula créditos para compra one-time basada en precio.
   * @param {number} amountUSD - Monto en USD
   * @param {number} [creditsPerUSD=71.4286] - Ratio de conversión
   * @returns {number} Créditos que se obtienen
   */
  const calculatePurchaseCredits = (amountUSD, creditsPerUSD = 71.4286) => {
    return Math.floor(amountUSD * creditsPerUSD);
  };

  return {
    calculatePlanCredits,
    calculateGenerations,
    calculatePurchaseCredits,
  };
};
