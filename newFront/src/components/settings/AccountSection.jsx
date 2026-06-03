import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Mail, Coins, LogOut } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useUserStore } from '../../store/useUserStore';
import { useToasts } from '../../hooks/useToasts';

/**
 * Sección de cuenta en Settings.
 * Muestra email, plan, créditos y botón de logout.
 */
export const AccountSection = ({ user }) => {
    const navigate = useNavigate();
    const logout = useUserStore((state) => state.logout);
    const { addToast } = useToasts();

    const handleLogout = async () => {
        try {
            await supabase.auth.signOut();
            logout();
            addToast({ message: 'Sesión cerrada exitosamente', type: 'success' });
            navigate('/');
        } catch (error) {
            console.error('Error during logout:', error);
            addToast({ message: 'Error al cerrar sesión', type: 'error' });
        }
    };

    // Calcular total de créditos
    const purchasedCredits = user.purchased_credits || 0;
    const subscriptionCredits = user.subscription_credits || 0;
    const totalCredits = purchasedCredits + subscriptionCredits;

    return (
        <div className="bg-white dark:bg-neutral-900/50 rounded-md shadow-md p-6 border border-neutral-200 dark:border-neutral-800">
            <h2 className="text-xl font-semibold mb-6 text-neutral-800 dark:text-neutral-200 flex items-center">
                <Box className="mr-3 text-primary-500" />
                Cuenta
            </h2>

            <div className="space-y-4">
                {/* Email */}
                <div className="flex items-center text-neutral-700 dark:text-neutral-300">
                    <Mail className="mr-3" />
                    <span>{user.email}</span>
                </div>

                {/* Plan */}
                <div className="flex items-center justify-between">
                    <p className="text-neutral-700 dark:text-neutral-300">
                        <strong>Plan:</strong>{' '}
                        <span className="font-semibold text-primary-500 capitalize">
                            {user.plan_type || 'free'}
                        </span>
                    </p>
                    <button
                        onClick={() => navigate('/billing')}
                        className="px-3 py-1 text-sm bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-md hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors"
                    >
                        Gestionar Plan
                    </button>
                </div>

                {/* Credits Section */}
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-700">
                    <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-neutral-200 flex items-center">
                        <Coins className="mr-3 text-yellow-500" />
                        Créditos
                    </h3>

                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <span className="text-neutral-700 dark:text-neutral-300">Créditos Comprados:</span>
                            <span className="font-mono text-neutral-900 dark:text-white">
                                {purchasedCredits.toLocaleString()}
                            </span>
                        </div>

                        <div className="flex justify-between">
                            <span className="text-neutral-700 dark:text-neutral-300">Créditos de Suscripción:</span>
                            <span className="font-mono text-neutral-900 dark:text-white">
                                {subscriptionCredits.toLocaleString()}
                            </span>
                        </div>

                        {user.subscription_credits_expires_at && (
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 text-right">
                                Expiran el {new Date(user.subscription_credits_expires_at).toLocaleDateString()}
                            </p>
                        )}

                        <div className="flex justify-between font-bold text-lg pt-2 border-t border-neutral-200 dark:border-neutral-700">
                            <span className="text-neutral-900 dark:text-white">Total:</span>
                            <span className="font-mono text-primary-500">
                                {totalCredits.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/billing')}
                        className="w-full mt-6 px-4 py-2 bg-primary-500 text-white rounded-md hover:bg-primary-600 transition-colors font-semibold"
                    >
                        Comprar Créditos
                    </button>
                </div>

                {/* Logout Button */}
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-700">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-md hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors"
                    >
                        <LogOut size={18} />
                        Cerrar Sesión
                    </button>
                </div>
            </div>
        </div>
    );
};
