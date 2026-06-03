import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import {
  Home,
  Library,
  Film,
  Bot,
  Waves,
  LogOut,
  Wand2,
  LogIn,
} from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { Link, useLocation } from 'react-router-dom';
import { useActivityStatus } from '../../hooks/useActivityStatus';
import { UtilityNavGroup } from '../UtilityNavGroup';
import { CreditIndicator } from '../CreditIndicator';

// NAV_ITEMS se mantiene igual...
const NAV_ITEMS = {
  main: [
    { id: 'dashboard', path: '/dashboard', labelKey: 'sidebar.home', icon: Home },
    { id: 'library', path: '/library', labelKey: 'sidebar.library', icon: Library },
  ],
  creation: [
    { id: 'imageCustom', path: '/tools/image', labelKey: 'sidebar.imageGeneration', icon: Wand2 },
    { id: 'video', path: '/tools/video', labelKey: 'sidebar.videoGeneration', icon: Film },
  ],
  editing: [
    { id: 'chatEdit', path: '/tools/image-edit', labelKey: 'sidebar.chatEdit', icon: Bot, isNew: true },
    { id: 'videoEdit', path: '/tools/video-edit', labelKey: 'sidebar.videoEdit', icon: Bot, isNew: true },
  ],
  other: [
    { id: 'billing', path: '/billing', labelKey: 'sidebar.premiumPlans', icon: Waves },
  ],
};

const NavItem = React.memo(({ item, isExpanded, onClose }) => {
  const { t } = useTranslation('layout');
  const { pathname } = useLocation();
  const isActive = pathname === item.path;

  // CAMBIO: h-11 -> h-10 (40px) para un look más compacto pero clicable
  // Reduje el tamaño del texto a text-sm (14px) para más elegancia
  return (
    <Link
      to={item.path}
      onClick={onClose}
      className={`group relative flex items-center h-10 rounded-md text-sm transition-all duration-200
        ${isExpanded ? 'w-full px-3 gap-3' : 'justify-center'}
        ${isActive
          ? 'bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-200'
          : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800'
        }
      `}
      aria-label={!isExpanded ? t(item.labelKey) : undefined}
      aria-current={isActive ? 'page' : undefined}
    >
      {isActive && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 bg-primary-500 rounded-r-full shadow-[0_0_10px_1px] shadow-primary-500/80" />
      )}
      
      {/* CAMBIO: Contenedor de icono ajustado a h-10 w-10 */}
      <div className={`flex items-center justify-center shrink-0 ${
        isExpanded ? '' : 'w-10 h-10 rounded-md bg-transparent group-hover:bg-neutral-800/50 transition-all'
      }`}>
        {/* CAMBIO: Icono ligeramente más pequeño (w-4.5) si quieres más sutileza, o dejar w-5 */}
        <item.icon className={`w-5 h-5 ${isActive ? 'text-primary-500' : ''}`} />
      </div>

      {isExpanded && (
        <div className="flex-1 flex items-center justify-between overflow-hidden">
          <span className={`truncate ${isActive ? 'font-semibold' : 'font-medium'}`}>
            {t(item.labelKey)}
          </span>
          {item.isNew && (
            <span className="text-[10px] bg-primary-500 text-white font-bold px-1.5 py-0.5 rounded-full ml-2">
              {t('sidebar.alpha')}
            </span>
          )}
        </div>
      )}
    </Link>
  );
});

const NavSection = React.memo(({ title, items, isExpanded, onClose }) => {
  const { t } = useTranslation('layout');

  return (
    <div className="mb-1">
      {/* CAMBIO: Margen inferior reducido mb-2 -> mb-1.5 */}
      {title && isExpanded && (
        <h4 className="px-3 mb-1.5 text-[11px] font-bold text-neutral-400 uppercase tracking-wider opacity-80">
          {t(title)}
        </h4>
      )}
      <div className="space-y-0.5"> {/* CAMBIO: Espacio entre items reducido a 2px */}
        {items.map((item) => (
          <NavItem key={item.id} item={item} isExpanded={isExpanded} onClose={onClose} />
        ))}
      </div>
    </div>
  );
});

const SidebarContent = React.memo(({ isExpanded, onClose, className = '' }) => {
  const { t } = useTranslation('layout');
  const { isAuthenticated, logout } = useAuth();
  const { openLoginModal, toggleActivityCenter } = useUIStore();
  const { isProcessing, hasUnseenCompleted, markItemsAsSeen } = useActivityStatus();

  const handleToggleActivityCenter = useCallback(() => {
    toggleActivityCenter();
    if (hasUnseenCompleted) markItemsAsSeen();
  }, [hasUnseenCompleted, markItemsAsSeen, toggleActivityCenter]);

  const handleLogin = useCallback(() => {
    openLoginModal();
    onClose?.();
  }, [onClose, openLoginModal]);

  return (
    <div className={`flex flex-col h-full bg-[rgb(var(--background-secondary))] overflow-y-auto overflow-x-hidden scrollbar-hide ${className}`}>
      {/* CAMBIO: Header reducido de h-20 (80px) a h-16 (64px) */}
      <div className={`flex items-center h-16 shrink-0 ${isExpanded ? 'px-4' : 'justify-center'}`}>
        <Link to="/dashboard" onClick={onClose} className="flex items-center gap-2">
          {/* Logo un poco más pequeño w-7 en vez de w-8 */}
          <Waves className="w-7 h-7 text-primary-500" />
          {isExpanded && (
            <span className="text-lg font-bold text-neutral-900 dark:text-white tracking-tight">
              OceanicLab
            </span>
          )}
        </Link>
      </div>

      {/* CAMBIO: Padding vertical nav reducido py-4 -> py-2. space-y-6 -> space-y-4 */}
      <nav className="flex-1 px-2 py-2 space-y-4">
        <NavSection items={NAV_ITEMS.main} isExpanded={isExpanded} onClose={onClose} />
        <NavSection title="sidebar.creation" items={NAV_ITEMS.creation} isExpanded={isExpanded} onClose={onClose} />
        <NavSection title="sidebar.editing" items={NAV_ITEMS.editing} isExpanded={isExpanded} onClose={onClose} />
      </nav>

      <div className="mt-auto px-2 pb-3 space-y-1">
        <NavSection items={NAV_ITEMS.other} isExpanded={isExpanded} onClose={onClose} />

        {isAuthenticated && (
          <div className="hidden lg:block py-1">
            <CreditIndicator isExpanded={isExpanded} />
          </div>
        )}

        {/* Botón Login/Logout: Altura reducida a h-10 */}
        {isAuthenticated ? (
          <button
            onClick={logout}
            className={`flex items-center w-full h-10 rounded-md text-sm transition-all duration-200 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
              isExpanded ? 'px-3 gap-3' : 'justify-center'
            }`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {isExpanded && <span className="font-medium">{t('sidebar.signOut')}</span>}
          </button>
        ) : (
          <button
            onClick={handleLogin}
            className={`flex items-center w-full h-10 rounded-md text-sm transition-all duration-200 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
              isExpanded ? 'px-3 gap-3' : 'justify-center'
            }`}
          >
            <LogIn className="w-5 h-5 flex-shrink-0" />
            {isExpanded && <span className="font-medium">{t('sidebar.signIn')}</span>}
          </button>
        )}

        <div className="border-t border-neutral-200 dark:border-neutral-800 my-1.5 mx-0" />

        <UtilityNavGroup
          isExpanded={isExpanded}
          handleToggleActivityCenter={handleToggleActivityCenter}
          hasUnseenCompleted={hasUnseenCompleted}
          isProcessing={isProcessing}
        />
      </div>
    </div>
  );
});

export const Sidebar = React.memo(({ isMobileOpen, setIsMobileOpen }) => {
  const [isDesktopExpanded, setIsDesktopExpanded] = useState(false);
  const sidebarRef = useRef(null);

  const handleMouseEnter = useCallback(() => setIsDesktopExpanded(true), []);
  const handleMouseLeave = useCallback(() => setIsDesktopExpanded(false), []);

  return (
    <>
      {/* Desktop */}
      <aside
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        // CAMBIO: Padding del contenedor principal reducido de py-3 pl-3 a py-2 pl-2 para aprovechar espacio
        className={`hidden lg:flex flex-col fixed left-0 top-0 bottom-0 z-40 transition-[width] duration-300 py-2 pl-2 ${
          isDesktopExpanded ? 'w-64' : 'w-[4.5rem]' // Ajuste w-20 (5rem) a w-[4.5rem] para ser más compacto
        }`}
      >
        <SidebarContent 
          isExpanded={isDesktopExpanded} 
          className="rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xl"
        />
      </aside>

      {/* Mobile */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileOpen(false)} />
          <div ref={sidebarRef} className="relative w-64 h-full bg-[rgb(var(--background-secondary))] animate-slide-in-from-right">
            <SidebarContent isExpanded onClose={() => setIsMobileOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
});