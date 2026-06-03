import React, { useState, useMemo } from 'react';
import { Zap, Loader2, Info } from 'lucide-react';
import { useUserStore } from '../../store/useUserStore';
import { useUIStore } from '../../store/useUIStore';

const CREDITS_PER_USD = 71.4286;

export const PurchasesTab = ({ onPurchase, paymentLoading }) => {
  const user = useUserStore((state) => state.user);
  const addToast = useUIStore((state) => state.addToast);
  const [purchaseAmount, setPurchaseAmount] = useState('20');

  const {
    numericAmount,
    baseCredits,
    volumeBonusCredits,
    subscriberBonusCredits,
    totalCredits,
    isEligibleSubscriber,
    volumeDiscountPercentage,
    subscriberDiscountPercentage,
  } = useMemo(() => {
    const numeric = parseFloat(purchaseAmount) || 0;
    const base = Math.floor(numeric * CREDITS_PER_USD);

    let volumeDiscountPercentage = 0;
    if (numeric > 40) volumeDiscountPercentage = 0.1;
    else if (numeric > 20) volumeDiscountPercentage = 0.05;
    const volumeBonus = Math.floor(base * volumeDiscountPercentage);

    const eligiblePlans = ['plan_standard', 'plan_pro', 'plan_premium'];
    const isEligible = user?.subscription?.plan_id ? eligiblePlans.includes(user.subscription.plan_id) : false;

    let subscriberDiscountPercentage = 0;
    if (isEligible) subscriberDiscountPercentage = 0.1;
    const subscriberBonus = Math.floor(base * subscriberDiscountPercentage);

    return {
      numericAmount: numeric,
      baseCredits: base,
      volumeBonusCredits: volumeBonus,
      subscriberBonusCredits: subscriberBonus,
      totalCredits: base + volumeBonus + subscriberBonus,
      isEligibleSubscriber: isEligible,
      volumeDiscountPercentage,
      subscriberDiscountPercentage,
    };
  }, [purchaseAmount, user]);

  const handleCreditPurchase = () => {
    if (numericAmount < 5) {
      addToast({ message: 'Mínimo de compra $5 USD', type: 'error' });
      return;
    }
    // ✅ Enviar monto numérico como itemId (será convertido a amount en payment.js)
    onPurchase({ type: 'pack', itemId: numericAmount.toString() });
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-lg p-6 grid md:grid-cols-2 gap-8 items-start">

        {/* Input Section */}
        <div className="space-y-4">
          <div>
            <label htmlFor="purchase-amount" className="block text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Monto a cargar (USD)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-lg font-bold text-neutral-500">$</span>
              <input
                id="purchase-amount"
                type="number"
                min="5"
                max="500"
                value={purchaseAmount}
                onChange={(e) => setPurchaseAmount(e.target.value)}
                className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg py-2 pl-8 pr-3 text-2xl font-bold text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none transition-all"
              />
            </div>
            <p className="text-xs text-neutral-500 mt-1">Mínimo $5 USD</p>
          </div>

          <button
            onClick={handleCreditPurchase}
            disabled={paymentLoading === numericAmount.toString() || numericAmount < 5}
            className="w-full bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white font-bold py-2.5 rounded-lg shadow-md transition-all flex items-center justify-center gap-2"
          >
            {paymentLoading === numericAmount.toString() ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Comprar Créditos'}
          </button>

          <button
            onClick={async () => {
              const { data: { session } } = await import('../../lib/supabase').then(m => m.supabase.auth.getSession());
              if (!session || !session.user) {
                alert("Debes iniciar sesión primero para agregar créditos.");
                return;
              }
              const mockSessionId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
              
              // Modificado: Llama directamente al endpoint público de confirmación sin requerir firma JWT válida
              try {
                // Modificado para usar la URL pública del backend
                const publicApiBaseUrl = import.meta.env.VITE_API_BASE_URL.replace('/api/v1', '/api/v1/public-payment');

                const response = await fetch(`${publicApiBaseUrl}/test-confirm-public`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({
                    sessionId: mockSessionId,
                    userId: session.user.id
                  })
                });

                const result = await response.json();
                if (response.ok) {
                  // Actualizar interfaz del usuario en el store
                  const fetchUser = useUserStore.getState().fetchUser;
                  if (fetchUser) {
                    await fetchUser();
                  } else {
                    // Fallback reload si fetchUser no existe en el store actual
                    window.location.reload();
                  }
                  alert(`¡Simulación exitosa! Se acreditaron 5,000 créditos de prueba.`);
                } else {
                  alert(`Error en simulación: ${result.message || 'Desconocido'}`);
                }
              } catch (e) {
                console.error(e);
                alert("Error de red al simular el pago.");
              }
            }}
            disabled={numericAmount < 5}
            className="w-full mt-2 bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-lg shadow-md transition-all flex items-center justify-center gap-2"
          >
            🔋 Carga Demo Rápida (Sin Pasarela)
          </button>
        </div>

        {/* Summary Section */}
        <div className="bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 rounded-lg p-5">
          <h4 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-primary-500" />
            Resumen de Créditos
          </h4>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600 dark:text-neutral-400">Base</span>
              <span className="font-semibold text-neutral-900 dark:text-white">{baseCredits.toLocaleString()}</span>
            </div>
            {volumeBonusCredits > 0 && (
              <div className="flex justify-between text-primary-600 dark:text-primary-400">
                <span>Bonus Volumen ({(volumeDiscountPercentage * 100).toFixed(0)}%)</span>
                <span className="font-semibold">+{volumeBonusCredits.toLocaleString()}</span>
              </div>
            )}
            {subscriberBonusCredits > 0 && (
              <div className="flex justify-between text-primary-600 dark:text-primary-400">
                <span>Bonus Suscriptor (10%)</span>
                <span className="font-semibold">+{subscriberBonusCredits.toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="border-t border-neutral-200 dark:border-neutral-700 my-3"></div>

          <div className="flex justify-between items-center">
            <span className="text-base font-bold text-neutral-900 dark:text-white">Total</span>
            <span className="text-xl font-black text-neutral-900 dark:text-white">{totalCredits.toLocaleString()}</span>
          </div>

          {isEligibleSubscriber && (
            <div className="mt-3 flex gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-800 p-2 rounded border border-neutral-200 dark:border-neutral-700">
              <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <p>Eres suscriptor: ¡10% extra en todas tus compras!</p>
            </div>
          )}
        </div>
      </div>
      <p className="text-center text-xs text-neutral-400 mt-4">Los créditos comprados nunca expiran.</p>
    </div>
  );
};