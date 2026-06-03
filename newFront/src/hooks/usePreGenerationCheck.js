import { useUserStore, selectIsAuthenticated, selectUserCredits } from '../store/useUserStore';
import { useUIStore } from '../store/useUIStore';
import { useTranslation } from './useTranslation';
import { useNavigate } from 'react-router-dom';

/**
 * Hook centralizado para verificar si un usuario puede realizar una acción
 * que consume créditos (ej. generar una imagen).
 *
 * @returns {{canGenerate: (requiredCredits: number) => boolean}}
 */
export const usePreGenerationCheck = () => {
  const isAuthenticated = useUserStore(selectIsAuthenticated);
  const credits = useUserStore(selectUserCredits);
  const { openLoginModal, addToast } = useUIStore();
  const { t } = useTranslation();
  const navigate = useNavigate();

  /**
   * Verifica si el usuario está autenticado y tiene suficientes créditos.
   * Si no cumple las condiciones, abre el modal de login o redirige a billing.
   * @param {number} requiredCredits - La cantidad de créditos necesarios para la acción.
   * @returns {boolean} - `true` si el usuario puede proceder, `false` si no.
   */
  const canGenerate = (requiredCredits = 1) => {
    // TEMPORARY: Bypass credit check for testing
    const SKIP_CREDIT_CHECK = false;

    // 1. Verificar si está logueado
    if (!isAuthenticated) {
      openLoginModal();
      return false;
    }

    // 2. Verificar si tiene créditos suficientes
    if (credits < requiredCredits) {
      if (SKIP_CREDIT_CHECK) {
        console.warn(`[DEV] Skipping credit check. Required: ${requiredCredits}, Available: ${credits}`);
        return true;
      }

      // ✅ Redirigir a /billing en lugar de solo mostrar toast
      addToast({
        message: t('hooks.preGenerationCheck.insufficientCredits') + ' Redirigiendo a planes...',
        type: 'warning',
      });

      // Redirigir a billing después de 1 segundo para que vea el toast
      setTimeout(() => {
        navigate('/billing');
      }, 1000);

      return false;
    }

    // 3. Si todo está en orden
    return true;
  };

  return { canGenerate };
};
