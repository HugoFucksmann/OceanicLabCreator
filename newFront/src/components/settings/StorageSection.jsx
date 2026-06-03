import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HardDrive } from 'lucide-react';

const BYTES_PER_GB = 1024 * 1024 * 1024;

/**
 * Sección de almacenamiento en Settings.
 * Muestra uso de storage con barra de progreso.
 */
export const StorageSection = ({ user }) => {
    const navigate = useNavigate();

    const storage_limit_bytes = (user.storage_limit_gb || 0) * BYTES_PER_GB;
    const storage_used_bytes = user.storage_used_bytes || 0;

    const percentage = storage_limit_bytes > 0
        ? (storage_used_bytes / storage_limit_bytes) * 100
        : 0;

    const formatBytes = (bytes, decimals = 2) => {
        if (bytes === 0) return '0 Bytes';

        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };

    return (
        <div className="bg-white dark:bg-neutral-900/50 rounded-md shadow-md p-6 border border-neutral-200 dark:border-neutral-800">
            <h2 className="text-xl font-semibold mb-4 text-neutral-800 dark:text-neutral-200 flex items-center">
                <HardDrive className="mr-3 text-primary-500" />
                Almacenamiento
            </h2>

            <div className="flex justify-between items-center mb-1">
                <span className="text-base font-medium text-neutral-500 dark:text-neutral-400">
                    {formatBytes(storage_used_bytes, 2)} / {formatBytes(storage_limit_bytes, 0)}
                </span>
                <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                    {percentage.toFixed(1)}%
                </span>
            </div>

            <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-2.5 relative">
                <div
                    className={`h-2.5 rounded-full transition-all ${percentage >= 90
                            ? 'bg-red-500'
                            : percentage >= 75
                                ? 'bg-yellow-500'
                                : 'bg-primary-500'
                        }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                ></div>
            </div>

            {percentage >= 85 && (
                <div className="text-right mt-3">
                    <button
                        onClick={() => navigate('/billing')}
                        className="text-sm font-semibold text-primary-500 hover:underline"
                    >
                        Gestionar Almacenamiento
                    </button>
                </div>
            )}

            {percentage >= 90 && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                    <p className="text-sm text-red-700 dark:text-red-300">
                        ⚠️ Tu almacenamiento está casi lleno. Considera actualizar tu plan.
                    </p>
                </div>
            )}
        </div>
    );
};
