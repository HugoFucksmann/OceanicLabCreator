import React from 'react';
import { RefreshCw, Cloud } from 'lucide-react';
import { toast } from 'react-hot-toast';

const SyncButton = ({ onSync, isSyncing, metadata, compact = false }) => {
  const { totalRemote = 0, pendingCount = 0 } = metadata || {};

  const handleSync = async () => {
    try {
      const result = await onSync();
      if (result && result.newCount > 0) {
        toast.success(`${result.newCount} items sincronizados`);
      } else {
        toast.success('Todo sincronizado');
      }
    } catch (error) {
      toast.error('Error al sincronizar');
    }
  };

  // Renderizado Compacto (para la barra de herramientas)
  if (compact) {
    return (
      <button
        onClick={handleSync}
        disabled={isSyncing}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium
          bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700
          text-zinc-600 dark:text-zinc-400 
          hover:bg-white dark:hover:bg-zinc-700 hover:text-primary-600 dark:hover:text-primary-400
          disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        title={pendingCount > 0 ? `${pendingCount} items pendientes de sincronizar` : "Sincronizar con la nube"}
      >
        <Cloud className="w-4 h-4" />
        <span>{pendingCount > 0 ? pendingCount : 'Sync'}</span>
        <RefreshCw className={`w-3 h-3 ml-1 ${isSyncing ? 'animate-spin' : 'opacity-0'}`} />
      </button>
    );
  }

  // Renderizado Normal (Botón grande)
  return (
    <button
      onClick={handleSync}
      disabled={isSyncing}
      className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg
        bg-primary-600 hover:bg-primary-700 text-white
        disabled:opacity-50 disabled:cursor-not-allowed
        transition-all shadow-sm"
    >
      {isSyncing ? (
        <>
          <RefreshCw className="w-4 h-4 animate-spin" />
          Sincronizando...
        </>
      ) : (
        <>
          <Cloud className="w-4 h-4" />
          {pendingCount > 0 ? `Faltan: ${pendingCount}` : 'Sincronizar'}
        </>
      )}
    </button>
  );
};

export default SyncButton;

