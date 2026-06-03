import React from 'react';
import { Modal } from './Modal';

export const ModelSelectorModal = React.memo(function ModelSelectorModal({
  isOpen,
  onClose,
  models,
  activeModelId,
  onModelSelect,
  title = 'Select a Model',
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="space-y-3 overflow-y-auto max-h-[70vh]">
        {models && models.length > 0 ? (
          models.map((model) => (
            <button
              key={model.id}
              onClick={() => onModelSelect(model.id)}
              className={`w-full p-4 rounded-md border-2 text-left transition-all duration-200 ${
                activeModelId === model.id
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-primary-500/50 hover:bg-primary-50/50 dark:hover:bg-primary-900/10'
              }`}
            >
              <h3 className="font-semibold text-lg text-neutral-900 dark:text-white">
                {model.display_name}
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                {model.parameters?.description || 'No description available.'}
              </p>
              <div className="text-xs text-neutral-500 dark:text-neutral-500 mt-2">
                Cost: {model.cost_per_generation || 1} credits
              </div>
            </button>
          ))
        ) : (
          <div className="text-center py-10">
            <p className="text-neutral-500 dark:text-neutral-400">
              No models available for this tool.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
});
