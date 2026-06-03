import React from 'react';
import { useUIStore } from '../store/useUIStore';
import { useTranslation } from 'react-i18next';

const ConfirmationModal = () => {
  const { t } = useTranslation('common');
  const {
    isConfirmationModalOpen,
    closeConfirmationModal,
    confirmationModalProps,
  } = useUIStore();

  if (!isConfirmationModalOpen) {
    return null;
  }

  const handleConfirm = () => {
    confirmationModalProps.onConfirm();
    closeConfirmationModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-fade-in-fast">
      <div className="bg-background-secondary rounded-lg shadow-xl p-6 w-full max-w-sm">
        <h2 className="text-xl font-bold text-text-primary mb-4">
          {confirmationModalProps.title}
        </h2>
        <p className="text-text-secondary mb-6">
          {confirmationModalProps.message}
        </p>
        <div className="flex justify-end space-x-4">
          <button
            onClick={closeConfirmationModal}
            className="px-4 py-2 rounded-md text-text-primary font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
          >
            {t('modal.cancel')}
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors"
          >
            {t('modal.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
