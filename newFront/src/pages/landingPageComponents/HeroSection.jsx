

import React, { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

const HeroSection = () => {
  const { t } = useTranslation('landing');
  const [videoSrc, setVideoSrc] = useState('');

  // --- Lógica del Video Wall (Optimizada) ---
  const videoRefs = useRef(new Map());

  useEffect(() => {
    const loadVideo = async () => {
      try {
        const modules = import.meta.glob('/public/assets/videos/hero/*.{mp4,webm}', { eager: true });
        const firstVideo = Object.values(modules)[0];
        if (firstVideo) setVideoSrc(firstVideo.default);
        else setVideoSrc("https://cdn.coverr.co/videos/coverr-cloudy-mountains-2746/1080p.mp4");
      } catch (e) {
        console.warn("Video not found, using fallback");
        setVideoSrc("https://cdn.coverr.co/videos/coverr-cloudy-mountains-2746/1080p.mp4");
      }
    };
    loadVideo();
  }, []);

  const config = useMemo(() => ({
    columns: 3,
    videosPerColumn: 3,
    duplicates: 2,
    clipDuration: 6,
  }), []);

  const handleVideoRef = useCallback((el, colIndex, videoIndex, isDuplicate) => {
    if (!el) return;
    const id = `${colIndex}-${videoIndex}-${isDuplicate ? 'dup' : 'orig'}`;
    videoRefs.current.set(id, el);
    const timeOffset = (colIndex + videoIndex) * config.clipDuration;

    const setInitialTime = () => {
      const safeTime = el.duration ? timeOffset % el.duration : 0;
      el.currentTime = safeTime;
    };

    if (el.readyState >= 1) setInitialTime();
    else el.onloadedmetadata = setInitialTime;
  }, [config.clipDuration]);

  useEffect(() => {
    if (!videoSrc) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) video.play().catch(() => { });
          else video.pause();
        });
      },
      { threshold: 0.1, rootMargin: '100px' }
    );
    videoRefs.current.forEach((video) => observer.observe(video));
    return () => observer.disconnect();
  }, [videoSrc]);

  const getAnimationStyle = (colIndex) => ({
    animation: `scroll ${40 + colIndex * 10}s linear infinite`,
    willChange: 'transform',
  });

  return (
    <section className="relative bg-background-primary overflow-hidden min-h-screen flex items-center">

      {/* 1. Elementos de Fondo Abstracto (Grid) */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none"></div>
      </div>

      <div className="container mx-auto px-5 relative z-20 pt-20 pb-12 lg:pt-0">
        <div className="grid lg:grid-cols-2 gap-12 items-center">

          {/* 2. Contenido de Texto (Con Animaciones de Entrada) */}
          <div className="max-w-2xl">

            {/* Tech Badge (Delay 0ms) */}
            <div className="animate-enter opacity-0 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-background-secondary border border-border mb-6 shadow-sm backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500"></span>
              </span>
              <span className="text-xs font-bold tracking-wider text-text-secondary uppercase">
                Powered by <span className="text-primary-500">Gemini Nano</span> & <span className="text-primary-500">Veo</span>
              </span>
            </div>

            {/* Title (Delay 100ms) */}
            <h1 className="animate-enter delay-100 opacity-0 text-5xl md:text-7xl font-bold text-text-primary tracking-tight leading-[0.9] mb-6 font-sans">
              {t('hero.title', 'Crea contenido visual impresionante con IA')}
            </h1>

            {/* Subtitle (Delay 200ms) */}
            <p className="animate-enter delay-200 opacity-0 text-lg text-text-secondary mb-10 leading-relaxed max-w-lg">
              {t('hero.subtitle', 'Genera y edita imágenes y videos de alta calidad en segundos. Potenciado por los modelos de IA más avanzados.')}
            </p>

            {/* CTAs (Delay 300ms) */}
            <div className="animate-enter delay-300 opacity-0 flex flex-col sm:flex-row gap-4">
              {/* Botón Primario: Shine Effect */}
              <a
                href="/dashboard"
                className="group relative overflow-hidden px-8 py-3.5 bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-lg font-bold shadow-lg shadow-primary-500/25 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-primary-500/40 text-center"
              >
                <span className="relative z-10">{t('hero.cta', 'Comenzar Gratis')}</span>
                {/* Destello que pasa */}
                <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[25deg] transition-all duration-1000 group-hover:animate-shine" />
              </a>

              {/* Botón Secundario: Glow & Glass */}
              <a
                href="#pricing"
                className="group relative px-8 py-3.5 bg-transparent border border-border text-text-primary rounded-lg font-bold transition-all duration-300 hover:border-primary-500/50 hover:text-primary-500 text-center overflow-hidden"
              >
                <span className="relative z-10">{t('hero.viewPlans', 'Ver Planes')}</span>
                {/* Fondo sutil al hover */}
                <div className="absolute inset-0 bg-primary-500/5 translate-y-full transition-transform duration-300 group-hover:translate-y-0" />
              </a>
            </div>
          </div>

          {/* Columna derecha vacía (Spacer para el video) */}
          <div className="hidden lg:block"></div>
        </div>
      </div>

      {/* 3. VIDEO WALL */}
      {videoSrc && (
        <div className="absolute top-0 right-0 h-full w-full lg:w-[55%] pointer-events-none z-0" aria-hidden="true">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-y-0 -right-[10%] w-[130%] grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 transform -rotate-6 origin-top-right opacity-60 lg:opacity-100">
              {Array.from({ length: config.columns }).map((_, colIndex) => (
                <div key={colIndex} className="flex flex-col gap-3 md:gap-4" style={getAnimationStyle(colIndex)}>
                  {Array.from({ length: config.videosPerColumn * config.duplicates }).map((_, totalIndex) => {
                    const realVideoIndex = totalIndex % config.videosPerColumn;
                    const isDuplicate = totalIndex >= config.videosPerColumn;
                    return (
                      <div key={totalIndex} className="relative rounded-lg overflow-hidden shadow-lg border border-white/5 bg-neutral-900/50">
                        <video
                          ref={(el) => handleVideoRef(el, colIndex, realVideoIndex, isDuplicate)}
                          src={videoSrc}
                          muted loop playsInline preload="metadata"
                          className="object-cover w-full h-48 md:h-64 lg:h-72 opacity-80"
                        />
                        <div className="absolute inset-0 bg-primary-900/10 mix-blend-overlay"></div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          {/* Gradientes de Integración */}
          <div className="absolute inset-y-0 left-0 w-full lg:w-2/3 bg-gradient-to-r from-background-primary via-background-primary/95 to-transparent z-10" />
          <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-background-primary via-background-primary/80 to-transparent z-10" />
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background-primary via-background-primary/50 to-transparent z-10" />
        </div>
      )}

      {/* 4. Estilos y Keyframes */}
      <style>{`
        @keyframes scroll {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes shine {
          0% { left: -100%; }
          100% { left: 200%; }
        }
        .group:hover .group-hover\\:animate-shine {
          animation: shine 1s;
        }
        @keyframes fadeInUp {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        .animate-enter {
            animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .delay-100 { animation-delay: 0.1s; }
        .delay-200 { animation-delay: 0.2s; }
        .delay-300 { animation-delay: 0.3s; }
      `}</style>
    </section>
  );
};

export default HeroSection;