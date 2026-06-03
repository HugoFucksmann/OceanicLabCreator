import { useState, useEffect, useCallback } from 'react';
import { getStorageUsage } from '../api/storage';
import { useUserStore } from '../store/useUserStore';
import { useUIStore } from '../store/useUIStore';

const WARNING_THRESHOLD = 0.90; // 90%

/**
 * Hook to manage and monitor user's storage usage.
 * It fetches usage data, calculates the percentage, and sets a global
 * warning flag if the usage exceeds a defined threshold.
 */
export const useStorage = () => {
  const [usage, setUsage] = useState({ usedBytes: 0, totalBytes: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const user = useUserStore((state) => state.user);
  const setShowStorageWarning = useUIStore((state) => state.setShowStorageWarning);

  const fetchUsage = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const usageData = await getStorageUsage();
      setUsage(usageData);

      // Check if usage exceeds the warning threshold
      if (usageData.totalBytes > 0) {
        const percentage = usageData.usedBytes / usageData.totalBytes;
        if (percentage > WARNING_THRESHOLD) {
          setShowStorageWarning(true);
        } else {
          setShowStorageWarning(false);
        }
      } else {
        // No total storage, so no warning
        setShowStorageWarning(false);
      }

    } catch (err) {
      setError(err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user, setShowStorageWarning]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const percentage = usage.totalBytes > 0 ? (usage.usedBytes / usage.totalBytes) * 100 : 0;

  return {
    ...usage,
    percentage,
    loading,
    error,
    refetch: fetchUsage, // Expose a refetch function
  };
};
