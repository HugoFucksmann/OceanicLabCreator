import React, { useState } from 'react';
import { Zap, Loader2, CheckCircle, Sparkles, TrendingUp, Star } from 'lucide-react';

const CREDITS_PER_IMAGE = 8;
const CREDITS_PER_VIDEO_SECOND = 30;

const BASE_FEATURES = [
  'Acceso a todos los modelos',
  'Sincronización multidispositivo',
  'Sin marca de agua',
  'Descargas ilimitadas',
  'Licencia comercial AI',
];

const TIERED_FEATURES = [
  { minPlan: 1, text: '2 generaciones simultáneas' },
  { minPlan: 1, text: 'Descuentos en packs de créditos' },
  { minPlan: 2, text: '10 generaciones simultáneas' },
  { minPlan: 2, text: 'Velocidad prioritaria (Fast GPU)' },
  { minPlan: 3, text: 'Generaciones simultáneas ilimitadas' },
  { minPlan: 3, text: 'Acceso anticipado a modelos Beta' },
];

const getAccumulatedFeatures = (planIndex) => {
  return TIERED_FEATURES.filter((item) => item.minPlan <= planIndex);
};

export const SubscriptionTab = ({
  plans,
  billingCycle,
  onBillingCycleChange,
  onPurchase,
  paymentLoading,
  calculateCredits,
}) => {
  const [selectedPlanId, setSelectedPlanId] = useState(plans[1]?.id || plans[0]?.id);
  const isYearly = billingCycle === 'yearly';
  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];
  const selectedPlanIndex = plans.findIndex((p) => p.id === selectedPlanId);
  
  const { totalCredits, bonusCredits, discountPercent } = calculateCredits(
    selectedPlan, billingCycle, selectedPlanIndex
  );

  const totalImages = Math.floor(totalCredits / CREDITS_PER_IMAGE);
  const totalVideoSeconds = Math.floor(totalCredits / CREDITS_PER_VIDEO_SECOND);
  const activeFeatures = getAccumulatedFeatures(selectedPlanIndex);
  
  const basePlanCredits = calculateCredits(plans[0], billingCycle, 0).totalCredits;
  const capacityMultiplier = selectedPlanIndex > 0 ? (totalCredits / basePlanCredits).toFixed(1) : null;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
        
        {/* --- CARD PRINCIPAL (IZQUIERDA) --- */}
        {/* Agregado transition-all para el efecto de crecimiento suave */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-lg p-6 relative overflow-hidden flex flex-col transition-all duration-300 ease-in-out">
          
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />

          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-4 relative z-10">
            <div>
              <h3 className="text-3xl font-bold text-neutral-900 dark:text-white mb-1">
                {selectedPlan.name}
              </h3>
              {capacityMultiplier && (
                <div className="inline-flex items-center gap-1.5 text-primary-700 dark:text-primary-300 text-xs font-bold bg-primary-100 dark:bg-primary-900/30 px-2 py-0.5 rounded-full">
                  <TrendingUp className="w-3 h-3" />
                  {capacityMultiplier}× capacidad
                </div>
              )}
            </div>
            {discountPercent > 0 && (
              <div className="bg-primary-500 text-white px-2.5 py-1 rounded-md text-xs font-bold shadow-sm">
                {discountPercent}% OFF
              </div>
            )}
          </div>

          {/* Caja de Stats (Bonus integrado para ahorrar altura) */}
          <div className="bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 rounded-lg p-4 mb-5 relative z-10">
            <div className="flex items-center gap-4 mb-3">
              <div className="bg-white dark:bg-neutral-800 p-2 rounded-lg shadow-sm">
                <Zap className="w-6 h-6 text-primary-500" />
              </div>
              <div className="flex flex-col">
                <p className="text-3xl font-black text-neutral-900 dark:text-white leading-none tracking-tight">
                  {(totalCredits / 1000).toFixed(1)}k
                </p>
                
                {/* 1. BONUS INTEGRADO AQUÍ */}
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                    créditos {isYearly ? 'al año' : 'mensuales'}
                  </span>
                  {bonusCredits > 0 && (
                    <span className="text-[10px] font-bold text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/40 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      +{bonusCredits} bonus
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex divide-x divide-neutral-200 dark:divide-neutral-700 pt-3 border-t border-neutral-200 dark:border-neutral-700">
              <div className="flex-1 text-center px-2">
                <p className="text-lg font-bold text-neutral-900 dark:text-white">{totalImages.toLocaleString()}</p>
                <p className="text-[10px] text-neutral-500 dark:text-neutral-400 uppercase tracking-wide font-semibold">imágenes</p>
              </div>
              <div className="flex-1 text-center px-2">
                <p className="text-lg font-bold text-neutral-900 dark:text-white">{totalVideoSeconds}s</p>
                <p className="text-[10px] text-neutral-500 dark:text-neutral-400 uppercase tracking-wide font-semibold">video</p>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="flex-1">
             <h4 className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-3">
               Características del plan
             </h4>
             {/* 2. Key en el div para forzar animación suave al cambiar de plan */}
             <div key={selectedPlanId} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 mb-6 animate-fade-in">
                {activeFeatures.map((feature, idx) => (
                  <div key={`tier-${idx}`} className="flex items-start gap-2.5">
                    <div className="bg-primary-100 dark:bg-primary-900/30 rounded-full p-0.5 mt-0.5">
                      <Star className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400 flex-shrink-0" fill="currentColor" />
                    </div>
                    <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">{feature.text}</span>
                  </div>
                ))}

                {BASE_FEATURES.map((feature, idx) => (
                  <div key={`base-${idx}`} className="flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-neutral-400 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">{feature}</span>
                  </div>
                ))}
                
                <div className="flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-neutral-400 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">{selectedPlan.storage_gb} GB Almacenamiento</span>
                </div>
             </div>
          </div>

          {/* 3. BOTÓN REDUCIDO (py-2.5) */}
          <button
            onClick={() => onPurchase({ type: 'subscription', itemId: selectedPlan.id, billingCycle })}
            disabled={paymentLoading === selectedPlan.id}
            className="w-full bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white font-bold py-2.5 px-4 rounded-lg shadow-md hover:shadow-primary-500/25 transition-all flex items-center justify-center gap-2 text-sm mt-auto"
          >
            {paymentLoading === selectedPlan.id ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Seleccionar Plan'}
          </button>
        </div>

        {/* --- SELECTOR DERECHA --- */}
        <div className="flex flex-col gap-4">
          <div className="bg-neutral-100 dark:bg-neutral-800 p-1.5 rounded-xl flex text-sm font-semibold">
            <button
              onClick={() => onBillingCycleChange('yearly')}
              className={`flex-1 py-2 rounded-lg transition-all ${isYearly ? 'bg-white dark:bg-neutral-700 shadow-sm text-neutral-900 dark:text-white' : 'text-neutral-500'}`}
            >
              Anual <span className="text-primary-500 text-xs ml-0.5">-20%</span>
            </button>
            <button
              onClick={() => onBillingCycleChange('monthly')}
              className={`flex-1 py-2 rounded-lg transition-all ${!isYearly ? 'bg-white dark:bg-neutral-700 shadow-sm text-neutral-900 dark:text-white' : 'text-neutral-500'}`}
            >
              Mensual
            </button>
          </div>

          <div className="space-y-3">
            {plans.map((plan, index) => {
              const { totalCredits: planCredits } = calculateCredits(plan, billingCycle, index);
              const price = isYearly ? plan.price_annually : plan.price_monthly;
              const pricePerMonth = isYearly ? (price / 12).toFixed(0) : price.toFixed(0);
              const isSelected = plan.id === selectedPlanId;
              const isPopular = index === 1;

              return (
                <button
                  key={plan.id}
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`w-full p-4 rounded-xl border-2 transition-all text-left relative group ${
                    isSelected
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 shadow-lg ring-0 scale-[1.02]'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md'
                  }`}
                >
                  {isPopular && (
                    <span className="absolute -top-2.5 right-4 bg-primary-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                      Recomendado
                    </span>
                  )}
                  
                  <div className="flex justify-between items-end mb-1">
                    <span className={`text-base font-bold ${isSelected ? 'text-primary-700 dark:text-primary-300' : 'text-neutral-700 dark:text-neutral-300'}`}>
                      {plan.name.replace('Plan ', '')}
                    </span>
                    <div className="text-right leading-none">
                       <span className="text-2xl font-black text-neutral-900 dark:text-white">${pricePerMonth}</span>
                       <span className="text-xs font-medium text-neutral-500 ml-0.5">/mes</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1.5 mt-2">
                    <div className={`p-1 rounded ${isSelected ? 'bg-primary-200 dark:bg-primary-800' : 'bg-neutral-100 dark:bg-neutral-800'}`}>
                        <Zap className={`w-3.5 h-3.5 ${isSelected ? 'text-primary-700 dark:text-primary-300' : 'text-neutral-500'}`} />
                    </div>
                    <span className={`text-sm font-semibold ${isSelected ? 'text-primary-800 dark:text-primary-200' : 'text-neutral-600 dark:text-neutral-400'}`}>
                      {(planCredits / 1000).toFixed(1)}k créditos
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};