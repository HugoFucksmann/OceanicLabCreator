import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { assets } from '../../lib/assets';
import { Play } from 'lucide-react';

const CategoryPill = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 ${
      active 
      ? 'bg-white text-black shadow-lg scale-105' 
      : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white border border-white/5'
    }`}
  >
    {label}
  </button>
);

const GalleryItem = ({ src, category, title, size }) => (
  <div className={`group relative overflow-hidden rounded-xl bg-neutral-900 ${size === 'large' ? 'col-span-1 md:col-span-2 row-span-2' : 'col-span-1 row-span-1'}`}>
    <video
      src={src}
      autoPlay loop muted playsInline
      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
    
    <div className="absolute bottom-0 left-0 w-full p-6 translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
        <span className="text-[10px] font-bold uppercase tracking-widest text-primary-400 mb-1 block">{category}</span>
        <h3 className="text-white font-bold text-lg leading-tight">{title}</h3>
    </div>

    {/* Play Icon Overlay */}
    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
            <Play size={20} className="text-white fill-white ml-1" />
        </div>
    </div>
  </div>
);

const VisualShowcaseSection = () => {
  const { t } = useTranslation('landing');
  const [filter, setFilter] = useState('All');

  const items = [
    { id: 1, category: 'Cinematography', title: 'Cyberpunk Pursuit', size: 'large', src: assets.showcase.mainVideo },
    { id: 2, category: 'Advertising', title: 'Perfume Commercial', size: 'normal', src: assets.features.ads.ad1.video },
    { id: 3, category: 'Social Media', title: 'Fashion Reel', size: 'normal', src: assets.features.composition.video },
    { id: 4, category: 'Gaming', title: 'Environment Design', size: 'normal', src: assets.features.styleTransfer.cyberpunk.main }, // Usando imagen como fallback si no hay video
    { id: 5, category: 'Architecture', title: 'Interior Visualization', size: 'normal', src: assets.features.upscale.after },
  ];

  return (
    <section className="py-24 bg-black relative">
      {/* Background Ambience */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1/2 bg-gradient-to-b from-primary-900/10 to-transparent pointer-events-none"></div>

      <div className="container mx-auto px-5 relative z-10">
        <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 font-sans">
              {t('showcase.title', 'Made with Oceanic')}
            </h2>
            <p className="text-lg text-neutral-400">
              {t('showcase.subtitle', 'From viral social content to high-end broadcast commercials. See what our community is creating.')}
            </p>
          </div>
          
          {/* Categories */}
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

        {/* Masonry-like Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 grid-rows-2 gap-4 h-[800px] md:h-[600px]">
           {items.map((item, index) => (
               <GalleryItem 
                   key={item.id}
                   {...item}
                   src={item.src} // Asegúrate de que assets tenga los videos correctos
               />
           ))}
        </div>
      </div>
    </section>
  );
};

export default VisualShowcaseSection;