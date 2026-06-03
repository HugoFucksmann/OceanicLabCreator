import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTools } from '../../data/dashboardData.js';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const HeroSection = () => {
  const { t } = useTranslation('dashboard');
  const navigate = useNavigate();
  const tools = getTools(t);
  
  // Estado para detectar el tema (copiado de tu lógica original para precisión)
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      setIsDark(root.classList.contains('dark'));
    });
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const videoSrc = isDark
    ? '/assets/dashboard/dash-dark.mp4'
    : '/assets/dashboard/dash-light.mp4';

  return (
    <section className="relative w-full rounded-[2rem] mb-16 overflow-hidden shadow-2xl shadow-primary-900/10 dark:shadow-black/40 group bg-neutral-100 dark:bg-neutral-900">
      {/* Video Background Layer */}
      <div className="absolute inset-0 z-0">
        <video
          key={isDark ? 'dark' : 'light'} // Fuerza el re-render al cambiar el tema
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover transition-opacity duration-700 opacity-80 dark:opacity-60" 
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
        
        {/* Cinematic Gradient Overlay - Ajustado para ser menos intrusivo */}
        <div 
          className={`absolute inset-0 transition-colors duration-500 
            ${isDark 
              ? 'bg-gradient-to-r from-black/70 via-black/40 to-transparent' 
              : 'bg-gradient-to-r from-white/90 via-white/60 to-transparent'
            }`} 
        />
      </div>

      {/* Content Container */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 p-8 md:p-12 lg:py-20 lg:px-16 items-center">
        
        {/* Left: Text Content */}
        <div className="lg:col-span-5 space-y-6">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border backdrop-blur-md ${
            isDark 
              ? 'bg-primary-500/20 border-primary-500/30 text-primary-300' 
              : 'bg-primary-500/10 border-primary-500/20 text-primary-700'
          }`}>
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-wider">{t('hero.badge')}</span>
          </div>
          
          <h1 className={`text-4xl md:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight ${
            isDark ? 'text-white' : 'text-neutral-900'
          }`}>
            {t('hero.title')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-purple-500">{t('hero.titleHighlight')}</span> <br />
            {t('hero.subtitle')}
          </h1>
          
          <p className={`text-lg max-w-md leading-relaxed ${
            isDark ? 'text-neutral-300' : 'text-neutral-600'
          }`}>
            {t('hero.description')}
          </p>
        </div>

        {/* Right: Tools Grid (Floating Glass Cards) */}
        <div className="lg:col-span-7">
          <div className="grid grid-cols-2 gap-4">
            {tools.map((tool, index) => {
              const Icon = tool.icon;
              return (
                <button
                  key={index}
                  onClick={() => navigate(tool.path)}
                  className={`group/card relative flex flex-col p-5 rounded-2xl text-left transition-all duration-300 border backdrop-blur-md
                    ${isDark 
                      ? 'bg-black/40 border-white/10 hover:bg-black/60 hover:border-primary-500/50' 
                      : 'bg-white/40 border-white/40 hover:bg-white/60 hover:border-primary-400/50 shadow-sm'
                    }`}
                >
                  <div className={`mb-4 p-3 w-fit rounded-xl transition-all duration-300 group-hover/card:scale-110 ${
                    isDark 
                      ? 'bg-gradient-to-br from-white/10 to-white/5 text-white group-hover/card:text-primary-400' 
                      : 'bg-white/80 text-primary-600 shadow-sm group-hover/card:text-primary-700'
                  }`}>
                    <Icon size={24} />
                  </div>
                  <div>
                    <h3 className={`font-bold text-lg mb-1 flex items-center gap-2 ${
                      isDark ? 'text-white' : 'text-neutral-900'
                    }`}>
                      {tool.title}
                      <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover/card:opacity-100 group-hover/card:translate-x-0 transition-all text-primary-500" />
                    </h3>
                    <p className={`text-sm line-clamp-2 ${
                      isDark ? 'text-neutral-400' : 'text-neutral-700'
                    }`}>
                      {tool.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};