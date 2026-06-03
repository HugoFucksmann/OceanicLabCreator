import React from 'react';
import { Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUserStore, selectUserCredits } from '../store/useUserStore';

export const CreditIndicator = React.memo(({ isExpanded }) => {
  const { t } = useTranslation('layout');
  const credits = useUserStore(selectUserCredits);

  return (
    <div
      className={`flex items-center w-full h-11 rounded-md ${isExpanded ? 'px-4 gap-3' : 'justify-center'}`}
      title={`${credits.toLocaleString()} ${t('sidebar.credits')}`}
    >
      <Zap className="w-5 h-5 text-primary-500 flex-shrink-0" />
      {isExpanded && (
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-lg text-neutral-900 dark:text-white">
            {credits.toLocaleString()}
          </span>
          <span className="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">
            {t('sidebar.credits')}
          </span>
        </div>
      )}
    </div>
  );
});