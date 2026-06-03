import React from 'react';
import { Trash2, Eye, Check, AlertTriangle, Loader } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const StatusIndicator = ({ status }) => {
  const { t } = useTranslation('common');
  if (status === 'pending' || status === 'processing') {
    return (
      <div className="flex flex-col items-center justify-center text-text-secondary">
        <Loader className="w-8 h-8 animate-spin mb-2" />
        <p className="text-sm font-semibold capitalize">{t(`status.${status}`)}...</p>
      </div>
    );
  }
  if (status === 'failed') {
    return (
      <div className="flex flex-col items-center justify-center text-red-500">
        <AlertTriangle className="w-8 h-8 mb-2" />
        <p className="text-sm font-semibold">{t('status.failed')}</p>
      </div>
    );
  }
  return null;
};

export const TaskCard = React.memo(({ task, isSelected, onSelect, onDelete, onView }) => {
  const { t } = useTranslation('common');
  const handleCardClick = (e) => {
    // Prevent triggering select when clicking a button
    if (e.target.closest('button')) {
      return;
    }
    onSelect(task.id);
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    onDelete(task.id);
  };

  const handleViewClick = (e) => {
    e.stopPropagation();
    onView(task);
  };

  const isCompleted = task.status === 'completed';

  return (
    <div
      className="group relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg bg-background-secondary shadow-md"
      onClick={handleCardClick}
    >
      {/* Media Content */}
      {isCompleted && task.thumbnail_url ? (
        <img
          src={task.thumbnail_url}
          alt={task.payload?.parts?.[0]?.data || t('media.generatedMedia')}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <StatusIndicator status={task.status} />
        </div>
      )}

      {/* Selection Overlay */}
      {isSelected && (
        <div className="absolute inset-0 bg-primary-500/30 ring-4 ring-primary-500">
          <div className="absolute top-2 left-2 w-6 h-6 flex items-center justify-center rounded-full bg-primary-500 text-white">
            <Check className="w-4 h-4" />
          </div>
        </div>
      )}

      {/* Action Overlay on Hover (only if not selected and completed) */}
      {!isSelected && isCompleted && (
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center space-x-4">
          <button
            onClick={handleDeleteClick}
            className="p-3 rounded-full bg-white/20 text-white hover:bg-red-500"
            title={t('actions.delete')}
          >
            <Trash2 className="w-5 h-5" />
          </button>
          <button
            onClick={handleViewClick}
            className="p-3 rounded-full bg-white/20 text-white hover:bg-blue-500"
            title={t('actions.view')}
          >
            <Eye className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
});
