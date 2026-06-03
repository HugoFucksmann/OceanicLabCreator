import React, { useState } from 'react';
import { Package, ShoppingCart, Loader2 } from 'lucide-react'; // Importamos Loader2
import { SubscriptionTab } from './SubscriptionTab';
import { PurchasesTab } from './PurchasesTab';
import { usePlansStore } from '../../store/usePlansStore';
import { usePaymentFlow } from '../../hooks/usePaymentFlow';
import { useCreditCalculations } from '../../hooks/useCreditCalculations';

import { useAuthGuard } from '../../hooks/useAuthGuard';

export const PurchaseOptions = () => {
  const [activeTab, setActiveTab] = useState('subscriptions');
  const [billingCycle, setBillingCycle] = useState('yearly');

  const { plans, isLoading } = usePlansStore();
  const { initiatePayment, paymentLoading } = usePaymentFlow();
  const { calculatePlanCredits } = useCreditCalculations();
  const { guardAction } = useAuthGuard();

  const handlePurchase = (planId, cycle) => {
    guardAction(() => {
      initiatePayment(planId, cycle);
    });
  };

  const paidPlans = plans.filter(plan => plan.id !== 'free');

  // --- LOADING MEJORADO ---
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] animate-fade-in">
        <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
        <p className="text-neutral-500 dark:text-neutral-400 font-medium text-sm">
          Cargando opciones de suscripción...
        </p>
      </div>
    );
  }

  // --- ESTADO VACÍO (Por si falla la carga) ---
  if (paidPlans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center px-4">
        <div className="bg-neutral-100 dark:bg-neutral-800 p-4 rounded-full mb-3">
          <Package className="w-8 h-8 text-neutral-400" />
        </div>
        <h3 className="text-lg font-bold text-neutral-900 dark:text-white">No hay planes disponibles</h3>
        <p className="text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs mx-auto">
          No pudimos cargar los planes en este momento. Por favor intenta recargar la página.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Tabs Navigation */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-1 shadow-sm">
          <button
            onClick={() => setActiveTab('subscriptions')}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${activeTab === 'subscriptions'
                ? 'bg-primary-500 text-white shadow-md'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
          >
            <Package className="w-4 h-4" />
            Suscripciones
          </button>
          <button
            onClick={() => setActiveTab('purchases')}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${activeTab === 'purchases'
                ? 'bg-primary-500 text-white shadow-md'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
          >
            <ShoppingCart className="w-4 h-4" />
            Compras
          </button>
        </div>
      </div>

      {activeTab === 'subscriptions' && (
        <SubscriptionTab
          plans={paidPlans}
          billingCycle={billingCycle}
          onBillingCycleChange={setBillingCycle}
          onPurchase={handlePurchase}
          paymentLoading={paymentLoading}
          calculateCredits={calculatePlanCredits}
        />
      )}

      {activeTab === 'purchases' && (
        <PurchasesTab
          onPurchase={handlePurchase}
          paymentLoading={paymentLoading}
        />
      )}
    </div>
  );
};