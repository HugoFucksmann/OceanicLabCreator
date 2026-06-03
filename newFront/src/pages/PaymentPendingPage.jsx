import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ArrowLeft } from 'lucide-react';

/**
 * Página de pago pendiente.
 * Muestra cuando el pago está en proceso pero no confirmado.
 */
const PaymentPendingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 px-4">
      <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-8 text-center">
        {/* Pending Icon */}
        <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <Clock className="w-12 h-12 text-blue-600 dark:text-blue-400 animate-pulse" />
        </div>
        
        {/* Title */}
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-3">
          Pago Pendiente
        </h1>
        
        {/* Description */}
        <p className="text-neutral-600 dark:text-neutral-400 mb-6">
          Tu pago está siendo procesado por el proveedor de pagos.
        </p>

        {/* Info Box */}
        <div className="mb-8 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg text-left">
          <h3 className="font-semibold text-neutral-900 dark:text-white mb-2">
            ¿Qué significa esto?
          </h3>
          <ul className="text-sm text-neutral-600 dark:text-neutral-400 space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              <span>Tu pago está en proceso de verificación</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              <span>Recibirás un email cuando se confirme</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              <span>Esto puede tomar desde unos minutos hasta 24 horas</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              <span>No se ha realizado ningún cargo todavía</span>
            </li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-3 px-6 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg transition-colors"
          >
            Ir al Dashboard
          </button>
          
          <button
            onClick={() => navigate('/billing')}
            className="w-full py-3 px-6 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            Volver a Planes
          </button>
        </div>

        {/* Support Link */}
        <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-700">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            ¿Tienes dudas?{' '}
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

export default PaymentPendingPage;
