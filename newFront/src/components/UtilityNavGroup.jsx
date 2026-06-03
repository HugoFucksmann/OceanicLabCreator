import React from 'react';
import { useTranslation } from 'react-i18next';
import { useActivityCount } from '../hooks/useActivityCount';
import { Link, useLocation } from 'react-router-dom';
import {
  Settings,
  HelpCircle,
  Bell,
} from 'lucide-react';
import { ThemeToggleButton } from './ui/ThemeToggleButton';

export const UtilityNavGroup = ({
  isExpanded,
  handleToggleActivityCenter,
  hasUnseenCompleted,
  isProcessing,
}) => {
  const { t } = useTranslation('layout');
  const location = useLocation();
  const activityCount = useActivityCount();

  const commonIconClasses = 'w-5 h-5 flex-shrink-0';
  const commonButtonClasses = 'flex items-center justify-center w-10 h-10 rounded-md text-base transition-all duration-200 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800';

  const isActive = (path) => location.pathname === path;

  if (!isExpanded) {
    return (
      <div className="flex justify-center py-2">
        <Settings className={commonIconClasses} />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-x-2 w-full py-2 px-2">
      {/* Settings */}
      <Link
        to="/settings"
        className={`${commonButtonClasses} ${isActive('/settings') ? 'bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-200' : ''}`}
        aria-label={t('sidebar.settings')}
      >
        <Settings className={commonIconClasses} />
      </Link>

      {/* Activity */}
      <button
        type="button"
        onClick={handleToggleActivityCenter}
        className={`${commonButtonClasses} hidden lg:flex`}
        aria-label={t('sidebar.activityCenter.title')}
      >
        <div className="relative">
          <Bell className={commonIconClasses} />
          {/* Activity Dot Indicator */}
          {activityCount > 0 && (
            <div className="absolute top-0 right-0 w-2 h-2 bg-primary-500 rounded-full border border-white dark:border-neutral-900"></div>
          )}
        </div>
      </button>

      {/* FAQ */}
      <Link
        to="/faq"
        className={`${commonButtonClasses} ${isActive('/faq') ? 'bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-200' : ''}`}
        aria-label={t('sidebar.faq')}
      >
        <HelpCircle className={commonIconClasses} />
      </Link>

      {/* Theme Toggle */}
      <ThemeToggleButton isExpanded={isExpanded} />
    </div>
  );
};
