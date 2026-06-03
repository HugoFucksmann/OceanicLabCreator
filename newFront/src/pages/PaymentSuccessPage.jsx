import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, Loader2, ArrowRight } from 'lucide-react';
import { getPaymentStatus } from '../api/payment';
import { useUserStore } from '../store/useUserStore';
import { usePaymentFlow } from '../hooks/usePaymentFlow';

/**
 * Página de confirmación de pago exitoso.
 * Hace polling del estado del pago y actualiza los créditos del usuario.
 */
const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get('session_id');
  
  const [status, setStatus] = useState('checking'); // 'checking' | 'success' | 'pending' | 'failed'
  const [attempts, setAttempts] = useState(0);
  const { clearPendingPayment } = usePaymentFlow();
  const fetchUser = useUserStore((state) => state.fetchUser);

  useEffect(() => {
    if (!sessionId) {
      navigate('/billing');
      return;
    }

    let interval;
    const maxAttempts = 30; // 30 intentos = 1 minuto

    const attemptsRef = React.useRef(0); // ✅ Use ref for attempts to avoid re-running effect

    const checkPaymentStatus = async () => {
      try {
        const { status: paymentStatus } = await getPaymentStatus(sessionId);
        
        if (paymentStatus === 'succeeded') {
          setStatus('success');
          await fetchUser?.();
          clearPendingPayment();
          if (interval) clearInterval(interval);
        } else if (paymentStatus === 'failed') {
          setStatus('failed');
          if (interval) clearInterval(interval);
        } else if (attemptsRef.current >= maxAttempts) {
          setStatus('pending');
          if (interval) clearInterval(interval);
        }
        
        attemptsRef.current += 1;
        setAttempts(attemptsRef.current); // Update state for UI
      } catch (error) {
        console.error('Error checking payment status:', error);
        if (attemptsRef.current >= maxAttempts) {
          setStatus('failed');
          if (interval) clearInterval(interval);
        }
      }
    };

    const triggerSimulationIfNeeded = async () => {
      if (searchParams.get('demo') === 'true') {
        try {
          // Llamar al endpoint de backend de simulación para auto-confirmar
          await fetch(`${import.meta.env.VITE_API_BASE_URL}/payments/test-confirm/${sessionId}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('sb-access-token') || ''}`
            }
          });
        } catch (e) {
          console.error('Simulation direct call failed', e);
        }
      }
      checkPaymentStatus();
      interval = setInterval(checkPaymentStatus, 2000);
    };

    triggerSimulationIfNeeded();

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sessionId, navigate, clearPendingPayment, fetchUser]); // ✅ Removed attempts from deps

  // Checking state
  if (status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 px-4">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-8 text-center">
          <Loader2 className="w-16 h-16 text-primary-500 animate-spin mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-3">
            Verificando tu pago...
          </h2>
          <p className="text-neutral-600 dark:text-neutral-400">
            Estamos confirmando tu transacción. Esto puede tomar unos segundos.
          </p>
          <div className="mt-6 text-sm text-neutral-500 dark:text-neutral-500">
            Intento {attempts} de 30
          </div>
        </div>
      </div>
    );
  }

  // Success state
  if (status === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 px-4">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-8 text-center">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
          </div>
          
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-3">
            ¡Pago Exitoso!
          </h1>
          
          <p className="text-neutral-600 dark:text-neutral-400 mb-8">
            Tu suscripción ha sido activada correctamente. Tus créditos ya están disponibles.
          </p>

          <div className="space-y-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-3 px-6 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Ir al Dashboard
              <ArrowRight className="w-5 h-5" />
            </button>
            
            <button
              onClick={() => navigate('/billing')}
              className="w-full py-3 px-6 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white font-semibold rounded-lg transition-colors"
            >
              Ver Planes
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pending/Timeout state
  if (status === 'pending') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-yellow-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 px-4">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-8 text-center">
          <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Loader2 className="w-12 h-12 text-yellow-600 dark:text-yellow-400" />
          </div>
          
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-3">
            Pago en Proceso
          </h1>
          
          <p className="text-neutral-600 dark:text-neutral-400 mb-8">
            Tu pago está siendo procesado. Recibirás un email de confirmación cuando se complete.
            Puedes cerrar esta página de forma segura.
          </p>

          <div className="space-y-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-3 px-6 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg transition-colors"
            >
              Ir al Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Failed state (redirect to failure page)
  if (status === 'failed') {
    navigate('/payment/failure');
    return null;
  }

  return null;
};

export default PaymentSuccessPage;
