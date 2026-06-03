import React, { useEffect } from 'react';
import { useModelsStore } from './store/useModelsStore';
import { usePlansStore } from './store/usePlansStore';
import { useSupabaseAuthListener } from './hooks/useSupabaseAuthListener';
import { useProjectFilterSync } from './hooks/useProjectFilterSync';
import { useSignedUrlRenewal } from './hooks/useSignedUrlRenewal';
import { useBlobAutoDownloader } from './hooks/useBlobAutoDownloader';
import AppRouter from './Router';
import LoginModal from './components/LoginModal';
import ErrorBoundary from './components/ErrorBoundary';
import ToastContainer from './components/toasts/ToastContainer';
import TaskProgressModal from './components/TaskProgressModal';
import { MediaViewerModal } from './components/modals/MediaViewerModal.jsx';
import ConfirmationModal from './components/ConfirmationModal';
import { GlobalCropperModal } from './components/modals/GlobalCropperModal';
import LibrarySelectorModal from './components/modals/LibrarySelectorModal';
import { CreateProjectModal } from './components/modals/CreateProjectModal';
import { ActivityCenter } from './components/layout/ActivityCenter';
import { useProfile } from './hooks/useProfile';
import { useUserStore } from './store/useUserStore';
import { Spinner } from './components/Spinner';

function App() {
  // Core application hooks
  useSupabaseAuthListener(); // Listens for auth changes and sets the session
  useProfile(); // Fetches profile data when a session is available
  // ✅ Realtime y Polling se manejan en las páginas de tools, no aquí
  useProjectFilterSync();
  useSignedUrlRenewal(); // Initialize URL renewal
  // useBlobAutoDownloader(); // ❌ DISABLED: Only download on manual sync, not on page load

  const isAuthLoading = useUserStore((state) => state.isAuthLoading);
  const fetchModels = useModelsStore((state) => state.fetchModels);
  const fetchPlans = usePlansStore((state) => state.fetchPlans);

  // ✅ FIX RE-RENDERS: Cargar datos iniciales solo una vez
  useEffect(() => {
    fetchModels();
    fetchPlans();
  }, []);

  // Render a loading screen while the initial auth state is being determined
  if (isAuthLoading) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-neutral-900">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
      
      {/* Global Modals and Toasts */}
      <LoginModal />
      <ToastContainer />
      <TaskProgressModal />
      <MediaViewerModal />
      <ConfirmationModal />
      <GlobalCropperModal />
      <LibrarySelectorModal />
      <CreateProjectModal />
      <ActivityCenter />
    </>
  );
}

export default App;
