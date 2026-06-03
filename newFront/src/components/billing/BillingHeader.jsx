import React from 'react';
import { Zap, HardDrive } from 'lucide-react';
import { StatCard } from './StatCard';
import { useTranslation } from 'react-i18next';

/**
 * Header de la página de billing con estadísticas del usuario.
 * 
 * @param {Object} props
 * @param {Object} props.user - Objeto de usuario con créditos y storage
 */
export const BillingHeader = ({ user }) => {
  const { t } = useTranslation('billing');
  if (!user) return null;

  const storageUsedMB = (user.storage_used_bytes / (1024 * 1024)).toFixed(0);
  const storageLimitMB = (user.storage_limit_gb * 1024).toLocaleString();

  return (
    <div className="mb-8 p-6 bg-white dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800 rounded-lg">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Title */}
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">
            {t('header.title')}
          </h2>
          <p className="text-neutral-500 dark:text-neutral-400 mt-1">
            {t('header.subtitle')}
          </p>
        </div>

        {/* Stats */}
        <div className="flex items-start gap-6">
          <StatCard
            icon={HardDrive}
            label={t('header.storage')}
            value={`${storageUsedMB} MB / ${storageLimitMB} MB`}
          />
          <StatCard
            icon={Zap}
            label={t('header.credits')}
            value={user.credits.toLocaleString()}
          />
        </div>
      </div>
    </div>
  );
};
