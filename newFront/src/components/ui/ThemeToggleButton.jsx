import React from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { useThemeStore } from '../../store/useThemeStore';
import { Sun, Moon } from 'lucide-react';

export const ThemeToggleButton = React.memo(function ThemeToggleButton({
  isExpanded,
}) {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useThemeStore();

  const renderIcon = (currentTheme) => {
    if (currentTheme === 'dark') {
      return <Moon className="w-5 h-5" />;
    }
    return <Sun className="w-5 h-5" />; // Default to Sun for light or system
  };

  return (
    <button
      onClick={toggleTheme}
      aria-label={t(`settings.toggleTheme`)} // Simplified label for now
      title={t(`settings.toggleTheme`)} // Simplified title for now
      className={`flex items-center rounded-md text-base transition-all duration-200 group relative
        text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800
        ${isExpanded ? 'w-10 h-10 justify-center' : 'w-10 h-10 justify-center'}`}
    >
      <div className="flex-shrink-0">
        {renderIcon(theme)}
      </div>
    </button>
  );
});
