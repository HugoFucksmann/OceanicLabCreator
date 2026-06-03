// Placeholder for translation hook
// In a real app, this would be connected to a library like i18next
import { useCallback } from 'react';

export const useTranslation = () => {
  const t = useCallback((key, options) => {
    // Return a simplified version for now, just to see the keys
    if (options) {
      return `${key} ${JSON.stringify(options)}`;
    }
    return key;
  }, []);

  return { t };
};
