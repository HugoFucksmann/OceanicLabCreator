import React from 'react';
import { Outlet } from 'react-router-dom';
import { useUserStore } from '../store/useUserStore';
import { useUIStore } from '../store/useUIStore';
import { supabase } from '../lib/supabase';
import SyncButton from './SyncButton';
import CreditIndicator from './CreditIndicator';
import { useDataSyncer } from '../hooks/useDataSyncer'; // Importar useDataSyncer

const MainLayout = () => {
  const user = useUserStore((state) => state.user);
  const openLoginModal = useUIStore((state) => state.openLoginModal);
  const { isSyncing, syncData, metadata, checkRemoteStatus } = useDataSyncer();

  // Check inicial de sincronización al montar el layout (una sola vez por usuario)
  React.useEffect(() => {
    if (user?.id) {
      checkRemoteStatus();
    }
  }, [user?.id, checkRemoteStatus]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-white shadow-sm z-10">
        <nav className="container mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-xl font-bold">OceanicFront</h1>
          <div className="flex items-center space-x-4">
            {/* Botón de sincronización global */}
            <SyncButton
              onSync={syncData}
              isSyncing={isSyncing}
              metadata={metadata}
              compact
            />
            {user ? (
              <div className="flex items-center space-x-4">
                <CreditIndicator />
                <button
                  onClick={handleLogout}
                  className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={openLoginModal}
                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
              >
                Login
              </button>
            )}
          </div>
        </nav>
      </header>
      <div className="flex-grow flex overflow-hidden">
        {/* Placeholder para la Sidebar */}
        <aside className="w-64 bg-gray-100 p-4 overflow-y-auto">
          <h2 className="font-bold text-lg">Sidebar</h2>
          <p className="text-sm text-gray-600 mt-2">Navegación y herramientas irán aquí.</p>
        </aside>
        <main className="flex-grow p-6 overflow-y-auto">
          <Outlet />
        </main>
        {/* Placeholder para el Activity Center */}
        <aside className="w-72 bg-gray-100 p-4 overflow-y-auto">
          <h2 className="font-bold text-lg">Activity Center</h2>
          <p className="text-sm text-gray-600 mt-2">Tareas en progreso y notificaciones irán aquí.</p>
        </aside>
      </div>
    </div>
  );
};

export default MainLayout;


