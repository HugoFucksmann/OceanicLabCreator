import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { assets } from '../../lib/assets';
import { Play } from 'lucide-react';

// Filtros estilo "Pill"
const CategoryPill = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`px-5 py-2 rounded-full text-sm font-bold transition-all duration-300 border backdrop-blur-md ${active
        ? 'bg-primary-500 text-white border-primary-500 shadow-[0_0_15px_rgba(6,182,212,0.4)] scale-105'
        : 'bg-background-secondary/50 text-text-secondary border-border hover:border-primary-500/50 hover:text-primary-500'
      }`}
  >
    {label}
  </button>
);

// Item de la galería con efecto Hover profesional
const GalleryItem = ({ src, category, title, size }) => (
  <div className={`group relative overflow-hidden rounded-2xl bg-neutral-900 border border-white/5 shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 ${size === 'large' ? 'col-span-1 md:col-span-2 row-span-2' : 'col-span-1 row-span-1'}`}>

    {/* Media */}
    <video
      src={src}
      autoPlay loop muted playsInline
      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90 group-hover:opacity-100"
    />

    {/* Gradiente Overlay constante para legibilidad */}
    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity duration-300" />

    {/* Contenido (Textos) */}
    <div className="absolute bottom-0 left-0 w-full p-6 translate-y-2 group-hover:translate-y-0 transition-transform duration-300 z-10">
      <span className="text-[10px] font-bold uppercase tracking-widest text-primary-400 mb-2 block opacity-0 group-hover:opacity-100 transition-opacity delay-75 duration-300">
        {category}
      </span>
      <h3 className="text-white font-bold text-lg leading-tight group-hover:text-primary-50 transition-colors">
        {title}
      </h3>
    </div>

    {/* Icono Play (Centrado) */}
    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none scale-50 group-hover:scale-100">
      <div className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl">
        <Play size={24} className="text-white fill-white ml-1" />
      </div>
    </div>
  </div>
);

const VisualShowcaseSection = () => {
  const { t } = useTranslation('landing');
  const [filter, setFilter] = useState('All');

  // Datos simulados (Assets fallback para seguridad)
  const items = [
    { id: 1, category: 'Cinematography', title: 'Cyberpunk Pursuit', size: 'large', src: assets.showcase?.mainVideo || "https://cdn.coverr.co/videos/coverr-cloudy-mountains-2746/1080p.mp4" },
    { id: 2, category: 'Advertising', title: 'Perfume Commercial', size: 'normal', src: assets.features?.ads?.ad1?.video || "https://cdn.coverr.co/videos/coverr-coffee-beans-falling-5636/1080p.mp4" },
    { id: 3, category: 'Social Media', title: 'Fashion Reel', size: 'normal', src: assets.features?.composition?.video || "https://cdn.coverr.co/videos/coverr-woman-looking-at-the-sea-2863/1080p.mp4" },
    { id: 4, category: 'Gaming', title: 'Environment Design', size: 'normal', src: "https://cdn.coverr.co/videos/coverr-walking-in-a-video-game-city-4536/1080p.mp4" },
    { id: 5, category: 'Architecture', title: 'Interior Visualization', size: 'normal', src: "https://cdn.coverr.co/videos/coverr-modern-architecture-4752/1080p.mp4" },
  ];

  return (
    <section id="showcase" className="py-24 relative bg-background-secondary overflow-hidden">

      {/* 1. FONDO DE TRANSICIÓN ARMONIOSA */}
      {/* Fondo base con Grid pequeño para diferenciar del Hero */}
      <div className="absolute inset-0 w-full h-full bg-grid-small-black/[0.05] dark:bg-grid-small-white/[0.05] pointer-events-none"></div>

      {/* Fade Top: Conecta suavemente con el Hero */}
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-background-primary to-transparent z-10 pointer-events-none"></div>

      {/* Fade Bottom: Conecta con la siguiente sección */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-background-primary to-transparent z-10 pointer-events-none"></div>

      <div className="container mx-auto px-5 relative z-20">

        {/* Header de la Sección */}
        <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-8">
          <div className="max-w-2xl relative">
            {/* Decoración de título */}
            <div className="absolute -left-6 top-2 w-1 h-12 bg-gradient-to-b from-primary-500 to-transparent rounded-full hidden md:block"></div>

            <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4 font-sans">
              {t('showcase.title', 'Made with Oceanic')}
            </h2>
            <p className="text-lg text-text-secondary">
              {t('showcase.subtitle', 'From viral social content to high-end broadcast commercials. See what our community is creating.')}
            </p>
          </div>

          {/* Categorías */}
          <div className="flex flex-wrap gap-2">
            {['All', 'Cinema', 'Ads', 'Social'].map(cat => (
              <CategoryPill
                key={cat}
                label={cat}
                active={filter === cat}
                onClick={() => setFilter(cat)}
              />
            ))}
          </div>
        </div>

        {/* Grid Masonry */}
        <div className="grid grid-cols-1 md:grid-cols-4 grid-rows-2 gap-6 h-[800px] md:h-[600px]">
          {items.map((item) => (
            <GalleryItem
              key={item.id}
              {...item}
            />
          ))}
        </div>

        {/* Botón "Ver más" flotante al fondo para incentivar scroll */}
        <div className="flex justify-center mt-12">
          <a href="/gallery" className="group flex items-center gap-2 text-sm font-bold text-text-secondary hover:text-primary-500 transition-colors">
            Explore full gallery
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
          </a>
        </div>
      </div>
    </section>
  );
};

export default VisualShowcaseSection;