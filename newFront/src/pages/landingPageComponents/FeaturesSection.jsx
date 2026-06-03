import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { assets } from '../../lib/assets';
import { Sparkles, ArrowRight, Layers, ShoppingBag, Shirt, User } from 'lucide-react';

// --- Slider Upscale (Sin cambios) ---
const UpscaleCard = ({ before, after }) => {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative w-full h-full min-h-[320px] rounded-2xl overflow-hidden group border border-border bg-neutral-900 shadow-sm transition-all hover:shadow-md">
      <div className="absolute inset-0 w-full h-full transition-transform duration-[2000ms] ease-out group-hover:scale-110">
        <img src={after} alt="Upscaled" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <img src={before} alt="Original" className="absolute inset-0 w-full h-full object-cover blur-[1px]" />
        </div>
      </div>
      <input
        type="range" min="0" max="100" value={pos} onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 w-full h-full cursor-col-resize opacity-0 z-30"
      />
      <div className="absolute top-0 bottom-0 w-0.5 bg-white z-20 shadow-[0_0_10px_rgba(0,0,0,0.5)] pointer-events-none" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 bg-white rounded-full p-1.5 shadow-md transform transition-transform group-hover:scale-125">
          <svg className="w-4 h-4 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" /></svg>
        </div>
      </div>
      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-2 py-1 rounded text-[10px] font-bold text-white uppercase border border-white/10 z-10">SD Res</div>
      <div className="absolute top-4 right-4 bg-primary-500 px-2 py-1 rounded text-[10px] font-bold text-white uppercase shadow-lg shadow-primary-500/30 z-10">4K Upscale</div>
    </div>
  );
};

// --- Style Transfer (ACTUALIZADO: Más grande y sin texto externo) ---
const StyleTransferCard = ({ styles }) => {
  const [active, setActive] = useState(0);
  return (
    <div className="relative w-full h-full min-h-[360px] rounded-2xl overflow-hidden border border-border flex flex-col bg-neutral-900 group shadow-sm hover:shadow-md transition-all">
      {/* Main Image Area */}
      <div className="absolute inset-0 w-full h-full">
        {styles.map((style, idx) => (
          <img
            key={idx} src={style.main} alt={style.name}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${idx === active ? 'opacity-100 scale-100' : 'opacity-0 scale-110'}`}
          />
        ))}
        {/* Degradado inferior para legibilidad */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none"></div>
      </div>

      {/* Controls Overlay */}
      <div className="absolute bottom-4 left-4 right-4 bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-3 flex items-center justify-between gap-3">
        <div className="pl-2 flex flex-col justify-center">
          {/* Etiqueta actualizada */}
          <span className="text-[10px] text-white/60 uppercase tracking-wider font-bold mb-0.5">Style Transfer</span>
          <span className="text-white font-bold text-base leading-none">{styles[active].name}</span>
        </div>

        {/* Miniaturas más grandes */}
        <div className="flex gap-2">
          {styles.map((style, idx) => (
            <button
              key={idx}
              onClick={() => setActive(idx)}
              className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 transition-all duration-300 ${idx === active ? 'border-primary-500 scale-105 shadow-[0_0_15px_rgba(6,182,212,0.4)]' : 'border-white/20 opacity-70 hover:opacity-100 hover:scale-105'}`}
            >
              <img src={style.thumb} alt={style.name} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- NAOBANANA PRO CARD (ACTUALIZADO: Preview en Base) ---
const FashionEditCard = () => {
  const [mode, setMode] = useState('base');

  const images = {
    base: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1000&auto=format&fit=crop",
    jacket: "https://images.unsplash.com/photo-1550614000-4b9519e02d60?q=80&w=1000&auto=format&fit=crop",
    bag: "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?q=80&w=1000&auto=format&fit=crop"
  };

  const config = {
    base: { label: "Base Model", icon: User, badge: "Original" },
    jacket: { label: "Leather Jacket", icon: Shirt, badge: "Generated" },
    bag: { label: "Designer Bag", icon: ShoppingBag, badge: "Generated" }
  };

  return (
    <div className="md:col-span-2 bg-[#09090b] border border-border rounded-2xl overflow-hidden group shadow-sm hover:shadow-lg transition-all min-h-[340px] flex flex-col md:flex-row">

      {/* Left: Controls */}
      <div className="w-full md:w-2/5 p-8 flex flex-col justify-center relative z-10 border-r border-white/5">
        <div className="inline-flex items-center gap-2 mb-4 px-2 py-1 rounded bg-amber-500/10 text-amber-500 border border-amber-500/10 w-max">
          <Layers size={12} />
          <span className="font-bold uppercase text-[10px] tracking-widest">NaoBanana Pro</span>
        </div>

        <h3 className="text-2xl font-bold text-white mb-2 leading-tight">
          Smart Fashion Edit
        </h3>

        <p className="text-gray-400 text-sm mb-6 leading-relaxed">
          Superimpose garments and accessories on any model instantly. Perfect for virtual try-on and e-commerce.
        </p>

        <div className="space-y-2">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Select Asset Layer</p>
          <div className="flex flex-col gap-2">
            {['base', 'jacket', 'bag'].map((key) => {
              const Icon = config[key].icon;
              return (
                <button
                  key={key}
                  onClick={() => setMode(key)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${mode === key
                      ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20 translate-x-1'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                >
                  <Icon size={14} />
                  {config[key].label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Visual */}
      <div className="w-full md:w-3/5 relative overflow-hidden bg-neutral-900">
        <div className="absolute inset-0">
          {Object.keys(images).map((key) => (
            <img
              key={key}
              src={images[key]}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${mode === key ? 'opacity-100' : 'opacity-0'}`}
              alt={key}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#09090b]/50 pointer-events-none"></div>
        </div>

        {/* Floating "Asset" Preview (Visible en todos los modos) */}
        <div className="absolute bottom-6 right-6 animate-fade-in-up">
          <div className="bg-white/10 backdrop-blur-md border border-white/20 p-2 rounded-xl shadow-2xl flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-black/50 overflow-hidden relative border border-white/10 group-hover:border-amber-500/50 transition-colors">
              {/* Zoomed Crop Simulation */}
              <img
                src={images[mode]}
                className="w-full h-full object-cover scale-[2] origin-center"
                alt="Asset Detail"
              />
            </div>
            <div className="pr-2">
              <p className="text-[10px] text-amber-400 uppercase tracking-wider font-bold mb-0.5">
                {config[mode].badge}
              </p>
              <p className="text-xs text-white font-medium">{config[mode].label}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const FeaturesSection = () => {
  const { t } = useTranslation('landing');

  const styleData = [
    { name: 'Cyberpunk', main: assets.features.styleTransfer.cyberpunk.main, thumb: assets.features.styleTransfer.cyberpunk.thumb },
    { name: 'Van Gogh', main: assets.features.styleTransfer.vanGogh.main, thumb: assets.features.styleTransfer.vanGogh.thumb },
    { name: 'Comic', main: assets.features.styleTransfer.comic.main, thumb: assets.features.styleTransfer.comic.thumb },
  ];

  return (
    <section className="py-24 bg-background-primary relative overflow-hidden">

      {/* Patrón de Fondo */}
      <div className="absolute inset-0 bg-dot-black/[0.05] dark:bg-dot-white/[0.05] pointer-events-none" />
      <div className="absolute inset-0 bg-background-primary [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)] pointer-events-none" />

      <div className="container mx-auto px-5 relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4 font-sans tracking-tight">
              {t('features.mainTitle', 'Full Creative Control')}
            </h2>
            <p className="text-lg text-text-secondary">
              {t('features.mainSubtitle', 'Everything you need in one powerful suite. From generation to enhancement.')}
            </p>
          </div>
        </div>

        {/* BENTO GRID LAYOUT */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* 1. IMAGE TO VIDEO */}
          <div className="md:col-span-2 relative rounded-2xl overflow-hidden border border-border bg-neutral-900 min-h-[400px] group shadow-sm hover:shadow-xl transition-shadow duration-500">
            <video
              src={assets.features.composition.video}
              autoPlay loop muted playsInline
              className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-700 scale-105 group-hover:scale-100"
            />

            {/* Input Images Stack */}
            <div className="absolute top-8 right-8 flex flex-col items-end gap-2 z-20 pointer-events-none">
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1 bg-black/50 px-2 py-0.5 rounded backdrop-blur">Inputs</span>
              <div className="flex -space-x-8 hover:space-x-1 transition-all duration-500">
                <div className="relative w-16 h-20 rounded-lg border-2 border-white/20 shadow-xl overflow-hidden transform rotate-6 translate-y-2 group-hover:rotate-3 group-hover:translate-y-0 transition-all duration-500">
                  <img src={assets.features.styleTransfer.cyberpunk.main} className="w-full h-full object-cover" alt="Source 1" />
                </div>
                <div className="relative w-16 h-20 rounded-lg border-2 border-white/20 shadow-xl overflow-hidden transform -rotate-3 group-hover:rotate-0 transition-all duration-500 z-10">
                  <img src={assets.features.styleTransfer.comic.main} className="w-full h-full object-cover" alt="Source 2" />
                </div>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black via-black/80 to-transparent p-8 pt-32">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 rounded bg-primary-500/20 border border-primary-500/30 text-[10px] font-bold text-primary-400 uppercase tracking-wider">Veo Model</span>
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Motion Synthesis</h3>
              <p className="text-neutral-300 text-sm max-w-md leading-relaxed">
                Turn static assets into cinematic 4K videos. The AI understands depth and context from your source images.
              </p>
            </div>
          </div>

          {/* 2. UPSCALE */}
          <div className="md:col-span-1 flex flex-col gap-4">
            <div className="flex-1">
              <UpscaleCard
                before={assets.features.upscale.before}
                after={assets.features.upscale.after}
              />
            </div>
            <div className="px-1">
              <h3 className="font-bold text-text-primary text-sm">4K Upscale</h3>
              <p className="text-xs text-text-secondary">Recover details & remove noise.</p>
            </div>
          </div>

          {/* 3. STYLE TRANSFER (Altura completa de la columna) */}
          <div className="md:col-span-1 flex flex-col h-full">
            <div className="flex-1 h-full">
              <StyleTransferCard styles={styleData} />
            </div>
            {/* Texto externo ELIMINADO */}
          </div>

          {/* 4. NAOBANANA PRO CARD */}
          <FashionEditCard />

        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;