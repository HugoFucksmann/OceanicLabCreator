import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserStore, selectUser, selectIsAuthenticated } from '../store/useUserStore';
import { AccountSection } from '../components/settings/AccountSection';
import { PreferencesSection } from '../components/settings/PreferencesSection';
import { StorageSection } from '../components/settings/StorageSection';
import { Zap, Loader2 } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';

/**
 * Página de Settings / Configuración.
 * Requiere autenticación.
 */
const SettingsPage = () => {
    const user = useUserStore(selectUser);
    const isAuthenticated = useUserStore(selectIsAuthenticated);
    const openLoginModal = useUIStore((state) => state.openLoginModal);
    const navigate = useNavigate();

    // Si no está autenticado, mostrar prompt de login
    if (!isAuthenticated || !user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 animate-fade-in">
                <Zap className="w-24 h-24 text-primary-500 mb-6" />
                <h2 className="text-3xl font-bold text-neutral-900 dark:text-white">
                    Accede a tu Configuración
                </h2>
                <p className="text-lg text-neutral-600 dark:text-neutral-300 mt-3 max-w-md">
                    Inicia sesión para gestionar tu cuenta, preferencias y configuración.
                </p>
                <button
                    onClick={openLoginModal}
                    className="mt-8 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-md shadow-lg transition-all duration-300 transform hover:scale-105 hover:from-primary-600 hover:to-primary-700"
                >
                    Iniciar Sesión
                </button>
            </div>
        );
    }

    // Calcular si mostrar storage (solo para planes pagos)
    const showStorage = user.plan_type !== 'starter' && user.plan_type !== 'free';

    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
            <h1 className="text-3xl font-bold mb-8 text-neutral-900 dark:text-white">
                Configuración
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Account & Credits Section */}
                <AccountSection user={user} />

                {/* Preferences & Storage Section */}
                <div className="space-y-8">
                    <PreferencesSection />
                    {showStorage && <StorageSection user={user} />}
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;
