import React from 'react';
import { BillingHeader } from '../components/billing/BillingHeader';
import { PurchaseOptions } from '../components/billing/PurchaseOptions';
import { useUserStore } from '../store/useUserStore';

/**
 * Página de Billing / Planes.
 * Muestra información del usuario y opciones de compra/suscripción.
 * Accesible públicamente, pero las compras requieren autenticación.
 */
const BillingPage = () => {
  const user = useUserStore((state) => state.user);
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Info note for non-authenticated users */}
      {!isAuthenticated && (
        <div className="mb-6 p-4 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-lg text-center">
          <p className="text-sm text-primary-700 dark:text-primary-300">
            💡 <strong>Inicia sesión</strong> para ver tus créditos actuales y gestionar tu suscripción
          </p>
        </div>
      )}

      {/* Header with user stats (only if authenticated) */}
      {isAuthenticated && user && <BillingHeader user={user} />}

      {/* Purchase Options */}
      <PurchaseOptions />

      {/* Security Banner */}
      <div className="mt-12 p-6 bg-white dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800 rounded-lg">
        <div className="flex items-start gap-4">
          <svg
            className="w-12 h-12 text-primary-500 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
          <div>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
              Pagos Seguros y Confiables
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Todas tus transacciones están protegidas con la más alta tecnología
              de encriptación y estándares de seguridad. Tu información financiera
              está a salvo con nosotros.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillingPage;
