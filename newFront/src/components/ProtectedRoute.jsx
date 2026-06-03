import React, { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useUserStore } from '../store/useUserStore';
import { useUIStore } from '../store/useUIStore';
import { Spinner } from './Spinner';

/**
 * Componente para proteger rutas que requieren autenticación.
 * Muestra un spinner mientras se verifica la sesión, abre el modal de login 
 * y redirige al dashboard si no está autenticado.
 */
const ProtectedRoute = () => {
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const isAuthLoading = useUserStore((state) => state.isAuthLoading);
  const openLoginModal = useUIStore((state) => state.openLoginModal);

  useEffect(() => {
    // If not loading and not authenticated, open login modal
    if (!isAuthLoading && !isAuthenticated) {
      openLoginModal();
    }
  }, [isAuthLoading, isAuthenticated, openLoginModal]);

  if (isAuthLoading) {
    // Muestra un spinner mientras se carga el estado de autenticación
    return (
      <div className="flex justify-center items-center h-screen w-screen bg-background-primary">
        <Spinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    // Si no está autenticado, redirige al dashboard (donde verá el modal de login)
    return <Navigate to="/dashboard" replace />;
  }

  // Si está autenticado, renderiza las rutas hijas
  return <Outlet />;
};

export default ProtectedRoute;
