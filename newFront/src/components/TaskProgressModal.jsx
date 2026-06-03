import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useUIStore } from '../store/useUIStore';
import { useTranslation } from 'react-i18next';

const TaskProgressModal = () => {
  const { t } = useTranslation('common');
  // Este modal necesita su propio estado en el store de UI
  const { isProgressModalOpen, closeProgressModal, progressModalOptions } = useUIStore();
  
  const activeTasks = useLiveQuery(
    async () => {
      const allTasks = await db.tasks.toArray();
      return allTasks.filter(t => t.status === 'pending' || t.status === 'processing');
    },
    [],
    []
  );

  const { isBlocking } = progressModalOptions || {};

  if (!isProgressModalOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="p-8 bg-white rounded-lg shadow-md w-full max-w-md relative">
        {!isBlocking && (
          <button
            onClick={closeProgressModal}
            className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 text-2xl"
          >
            &times;
          </button>
        )}
        <h1 className="text-2xl font-bold mb-4 text-center">{t('tasks.title')}</h1>
        {activeTasks.length > 0 ? (
          <div className="space-y-4">
            {activeTasks.map(task => (
              <div key={task.id} className="p-3 bg-gray-100 rounded-md">
                <p className="font-semibold truncate">{task.payload?.parts?.[0]?.data || t('tasks.taskItem')}</p>
                <p className="text-sm text-gray-600">{t('tasks.status')}: <span className="font-medium text-blue-600">{task.status}</span></p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-600">{t('tasks.noActiveTasks')}</p>
        )}
        {isBlocking && (
          <p className="text-center text-sm text-yellow-700 mt-4 bg-yellow-100 p-2 rounded">
            {t('tasks.blockingMessage')}
          </p>
        )}
      </div>
    </div>
  );
};

export default TaskProgressModal;
