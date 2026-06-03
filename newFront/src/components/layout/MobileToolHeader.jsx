import React from 'react';
import { useUIStore } from '../../store/useUIStore';
import { ChevronUp, ChevronDown } from 'lucide-react';

const MobileToolHeader = () => {
  const { isToolOutputVisibleOnMobile, toggleToolOutputOnMobile } = useUIStore();

  return (
    <button
      onClick={toggleToolOutputOnMobile}
      className="flex items-center gap-1 text-sm font-semibold text-neutral-700 dark:text-neutral-300 ml-2"
    >
      Results
      {isToolOutputVisibleOnMobile ? (
        <ChevronDown className="w-4 h-4" />
      ) : (
        <ChevronUp className="w-4 h-4" />
      )}
    </button>
  );
};

export default MobileToolHeader;
