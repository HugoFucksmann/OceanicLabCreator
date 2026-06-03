

import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Wand2, Mic2, ScanFace, Box,
  Palette, Ghost, Video, Languages,
  Sparkles, Fingerprint, Aperture, Layers
} from 'lucide-react';

const ToolCard = ({ icon: Icon, title, status, color }) => (
  <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-900/80 border border-white/5 backdrop-blur-sm w-64 shrink-0 hover:border-white/10 transition-colors group">
    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${color} bg-opacity-10 group-hover:bg-opacity-20 transition-all`}>
      <Icon size={20} className={color.replace('bg-', 'text-')} />
    </div>
    <div className="flex-1 min-w-0">
      <h4 className="text-sm font-bold text-zinc-200 truncate">{title}</h4>
      <div className="flex items-center gap-1.5 mt-0.5">
        <span className={`w-1.5 h-1.5 rounded-full ${status === 'live' ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' :
          status === 'beta' ? 'bg-amber-500 shadow-[0_0_5px_rgba(245,158,11,0.5)]' :
            'bg-purple-500 shadow-[0_0_5px_rgba(168,85,247,0.5)]'
          }`}></span>
        <span className={`text-[10px] uppercase font-bold tracking-wider ${status === 'live' ? 'text-green-500' :
          status === 'beta' ? 'text-amber-500' :
            'text-purple-500'
          }`}>
          {status === 'live' ? 'Ready' : status === 'beta' ? 'Beta Access' : 'Coming Soon'}
        </span>
      </div>
    </div>
  </div>
);

const LabsSection = () => {
  const { t } = useTranslation('landing');

  const toolsRow1 = [
    { icon: ScanFace, title: "Face Swap AI", status: "beta", color: "bg-pink-500 text-pink-500" },
    { icon: Mic2, title: "Voice Cloning", status: "soon", color: "bg-indigo-500 text-indigo-500" },
    { icon: Box, title: "Image to 3D", status: "soon", color: "bg-cyan-500 text-cyan-500" },
    { icon: Palette, title: "Palette Gen", status: "live", color: "bg-emerald-500 text-emerald-500" },
    { icon: Wand2, title: "Sketch to Art", status: "live", color: "bg-blue-500 text-blue-500" },
    { icon: Video, title: "Video Upscale", status: "beta", color: "bg-red-500 text-red-500" },
  ];

  const toolsRow2 = [
    { icon: Languages, title: "Video Dubbing", status: "soon", color: "bg-orange-500 text-orange-500" },
    { icon: Ghost, title: "Invisibility Cloak", status: "soon", color: "bg-zinc-500 text-zinc-500" },
    { icon: Sparkles, title: "Magic Relight", status: "beta", color: "bg-yellow-500 text-yellow-500" },
    { icon: Fingerprint, title: "Watermark Remover", status: "live", color: "bg-teal-500 text-teal-500" },
    { icon: Aperture, title: "Depth Map Gen", status: "live", color: "bg-lime-500 text-lime-500" },
    { icon: Layers, title: "Texture Tiling", status: "live", color: "bg-violet-500 text-violet-500" },
  ];

  return (
    <section className="py-16 bg-background-primary overflow-hidden relative">
      {/* Glow Effects */}
      <div className="absolute left-0 top-0 h-full w-20 bg-gradient-to-r from-background-primary to-transparent z-10"></div>
      <div className="absolute right-0 top-0 h-full w-20 bg-gradient-to-l from-background-primary to-transparent z-10"></div>

      <div className="container mx-auto px-5 mb-10 text-center relative z-10">
        <div className="inline-flex items-center gap-2 mb-2">
          <span className="animate-pulse w-2 h-2 rounded-full bg-purple-500"></span>
          <span className="text-xs font-bold text-purple-400 uppercase tracking-widest">OceanicLab R&D</span>
        </div>
        <h3 className="text-2xl md:text-3xl font-bold text-text-primary font-sans">
          Expanding the Ecosystem
        </h3>
        <p className="text-sm text-text-secondary mt-2">
          New specialized mini-tools added weekly.
        </p>
      </div>

      {/* Row 1: Left Scroll */}
      <div className="flex gap-4 mb-4 animate-scroll-left hover:pause w-max">
        {[...toolsRow1, ...toolsRow1, ...toolsRow1].map((tool, idx) => (
          <ToolCard key={`r1-${idx}`} {...tool} />
        ))}
      </div>

      {/* Row 2: Right Scroll */}
      <div className="flex gap-4 animate-scroll-right hover:pause w-max">
        {[...toolsRow2, ...toolsRow2, ...toolsRow2].map((tool, idx) => (
          <ToolCard key={`r2-${idx}`} {...tool} />
        ))}
      </div>

      {/* Estilos de animación Inline (para no depender de tailwind config extra) */}
      <style>{`
        @keyframes scroll-left {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes scroll-right {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        .animate-scroll-left {
          animation: scroll-left 40s linear infinite;
        }
        .animate-scroll-right {
          animation: scroll-right 40s linear infinite;
        }
        .hover\\:pause:hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  );
};

export default LabsSection;