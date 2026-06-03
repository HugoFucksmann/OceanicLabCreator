import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { XCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { usePaymentFlow } from '../hooks/usePaymentFlow';

/**
 * Página de error de pago.
 * Muestra mensaje de error y opciones para reintentar.
 */
const PaymentFailurePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearPendingPayment } = usePaymentFlow();
  
  const sessionId = searchParams.get('session_id');
  const errorMessage = searchParams.get('error') || 'El pago no pudo ser procesado';

  const handleRetry = () => {
    clearPendingPayment();
    navigate('/billing');
  };

  const handleGoHome = () => {
    clearPendingPayment();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-red-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 px-4">
      <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-8 text-center">
        {/* Error Icon */}
        <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <XCircle className="w-12 h-12 text-red-600 dark:text-red-400" />
        </div>
        
        {/* Title */}
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-3">
          Pago No Completado
        </h1>
        
        {/* Error Message */}
        <p className="text-neutral-600 dark:text-neutral-400 mb-2">
          {errorMessage}
        </p>
        
        <p className="text-sm text-neutral-500 dark:text-neutral-500 mb-8">
          No se realizó ningún cargo a tu cuenta. Puedes intentar nuevamente o contactar a soporte si el problema persiste.
        </p>

        {/* Session ID (for support) */}
        {sessionId && (
          <div className="mb-8 p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
              ID de Sesión (para soporte):
            </p>
            <p className="text-xs font-mono text-neutral-700 dark:text-neutral-300 break-all">
              {sessionId}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={handleRetry}
            className="w-full py-3 px-6 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            Intentar Nuevamente
          </button>
          
          <button
            onClick={handleGoHome}
            className="w-full py-3 px-6 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            Volver al Inicio
          </button>
        </div>

        {/* Support Link */}
        <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-700">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            ¿Necesitas ayuda?{' '}
            <a
              href="mailto:support@oceaniclab.com"
              className="text-primary-500 hover:text-primary-600 font-medium"
            >
              Contacta a soporte
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailurePage;
