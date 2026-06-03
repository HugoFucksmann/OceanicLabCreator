import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Waves, Menu, Bell } from 'lucide-react';
import { Spinner } from '../Spinner';
import { CreditIndicator } from '../CreditIndicator';
import { useUIStore } from '../../store/useUIStore';
import { useActivityCount } from '../../hooks/useActivityCount';
import { useTranslation } from 'react-i18next';
import { useTaskSync } from '../../hooks/useTaskSync';
import { useDataSyncer } from '../../hooks/useDataSyncer';
import { useUserStore, selectUser } from '../../store/useUserStore';

export const MainLayout = React.memo(() => {
  const { t } = useTranslation('layout');

  // ✅ Centralized Task Synchronization (Realtime + Polling)
  // This ensures all pages (Library, Generation, Tools) receive updates.
  useTaskSync();

  const location = useLocation();
  const { isAuthenticated, logout, loading: isLoading } = useAuth();
  const user = useUserStore(selectUser);
  
  // ✅ Initial Sync Check (Metadata)
  const { checkRemoteStatus } = useDataSyncer();
  
  useEffect(() => {
    if (user) {
      checkRemoteStatus();
    }
  }, [user, checkRemoteStatus]);

  const toggleActivityCenter = useUIStore((state) => state.toggleActivityCenter);
  const activityCount = useActivityCount();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const mainRef = React.useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (mainRef.current) {
        setIsScrolled(mainRef.current.scrollTop > 10);
      }
    };

    const mainElement = mainRef.current;
    if (mainElement) {
      mainElement.addEventListener('scroll', handleScroll);
    }
    return () => {
      if (mainElement) {
        mainElement.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  const isToolPage = location.pathname.startsWith('/tools/');
  const isLibraryPage = location.pathname === '/library';

  let mainClassName;
  if (isToolPage) {
    // Tool pages: no padding, no overflow (controlled by ToolPageLayout)
    mainClassName = 'flex-1 min-h-0 flex flex-col pt-24 lg:pt-0';
  } else if (isLibraryPage) {
    // Library page: padding but no overflow-y (controlled by GenerationGrid)
    mainClassName = 'flex-1 min-h-0 flex flex-col px-4 sm:px-6 lg:px-8 pt-24 lg:pt-4';
  } else {
    // Other pages: normal padding with overflow
    mainClassName = 'flex-1 min-h-0 overflow-y-auto pt-24 px-4 sm:px-6 lg:px-8 lg:pt-8 pb-8';
  }

  if (isLoading) {
    return (
      <div className="w-screen h-screen flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <header
        className={`lg:hidden fixed z-50 transition-all duration-300 ease-in-out flex items-center justify-between
          top-2 left-1/2 -translate-x-1/2 rounded-2xl bg-[rgb(var(--background-secondary))]/90 backdrop-blur-md shadow-lg border border-neutral-200 dark:border-neutral-800
          ${isScrolled
            ? 'h-12 w-auto px-4 gap-8'
            : 'h-16 w-[calc(100%-1rem)] px-4'
          }`}
      >
        <Link to="/dashboard" className="flex items-center gap-2 shrink-0">
          <Waves className={`text-primary-500 transition-all duration-300 ${isScrolled ? 'w-6 h-6' : 'w-8 h-8'}`} />
          <span
            className={`font-bold text-neutral-900 dark:text-white transition-all duration-300 overflow-hidden whitespace-nowrap
              ${isScrolled ? 'w-0 opacity-0 text-sm' : 'w-auto opacity-100 text-xl'}`}
          >
            OceanicLab
          </span>
        </Link>

        {/* Middle Section: Credits (Absolute centered) */}
        <div className={`absolute left-1/2 -translate-x-1/2 transition-all duration-300 ${isScrolled ? 'scale-90 opacity-0 pointer-events-none' : 'scale-100 opacity-100'}`}>
          {user && <CreditIndicator user={user} isExpanded />}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleActivityCenter}
            className="p-2 text-neutral-900 dark:text-white relative"
            aria-label={t('header.openActivityCenter')}
          >
            <Bell className={`transition-all duration-300 ${isScrolled ? 'w-5 h-5' : 'w-7 h-7'}`} />
            {/* Activity Dot Indicator */}
            {activityCount > 0 && (
              <div className="absolute top-2 right-2 w-2 h-2 bg-primary-500 rounded-full border border-white dark:border-neutral-900"></div>
            )}
          </button>
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 text-neutral-900 dark:text-white"
            aria-label={t('header.openSidebar')}
          >
            <Menu className={`transition-all duration-300 ${isScrolled ? 'w-6 h-6' : 'w-8 h-8'}`} />
          </button>
        </div>
      </header>

      <div className="flex h-screen bg-background-primary overflow-hidden">
        <Sidebar
          logout={logout}
          isMobileOpen={isMobileOpen}
          setIsMobileOpen={setIsMobileOpen}
        />
        {/* Spacer for fixed sidebar on desktop */}
        <div className="hidden lg:block w-20 flex-shrink-0" />

        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <main ref={mainRef} className={`${mainClassName} animate-fade-in`}>
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
});
