import React from 'react';
import { useTranslation } from 'react-i18next';
import { assets } from '../../lib/assets';
import { Folder, Image as ImageIcon, FileText, Clock, MoreVertical, Plus } from 'lucide-react';

// --- Sub-component: Asset Card ---
const AssetCard = ({ title, type, date, image, status = 'ready' }) => (
  <div className="group relative bg-[#18181b] border border-white/5 rounded-lg overflow-hidden hover:border-primary-500/50 hover:shadow-[0_0_15px_rgba(6,182,212,0.15)] transition-all duration-300">
    {/* Image Area */}
    <div className="aspect-square w-full relative overflow-hidden bg-[#09090b]">
      {status === 'processing' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
          <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[10px] text-primary-400 font-mono animate-pulse tracking-widest uppercase">Rendering</p>
        </div>
      ) : (
        <>
          <img src={image} alt={title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-70 group-hover:opacity-100" />
          {/* Type Badge */}
          <div className="absolute top-2 left-2 px-1.5 py-0.5 bg-black/60 backdrop-blur rounded text-[9px] font-bold text-white uppercase border border-white/10">
            {type}
          </div>
        </>
      )}
    </div>

    {/* Metadata Footer */}
    <div className="p-2.5 bg-[#18181b] border-t border-white/5 relative z-10">
      <h5 className="text-gray-200 text-xs font-bold truncate group-hover:text-primary-400 transition-colors">{title}</h5>
      <div className="flex justify-between items-center mt-1">
        <span className="text-[10px] text-gray-500">{date}</span>
        <MoreVertical size={12} className="text-gray-600 cursor-pointer hover:text-white" />
      </div>
    </div>
  </div>
);

// --- MAIN COMPONENT: Dashboard Mockup ---
const DashboardMockup = () => {
  return (
    <div className="relative rounded-xl bg-[#09090b] border border-white/10 shadow-2xl overflow-hidden flex flex-col md:flex-row h-[420px] w-full max-w-4xl mx-auto transform hover:scale-[1.01] transition-transform duration-500">

      {/* 1. SIDEBAR (Dark Slate) */}
      <div className="w-16 md:w-56 bg-[#121215] border-r border-white/5 flex flex-col py-4 z-10 shrink-0">
        {/* Traffic Lights */}
        <div className="flex gap-1.5 mb-8 px-6">
          <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]/80"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-[#febc2e]/80"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-[#28c840]/80"></div>
        </div>

        <div className="space-y-1 px-3">
          <p className="px-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-2 hidden md:block">Workspace</p>

          {/* Active Item */}
          <div className="flex items-center gap-3 px-3 py-2 rounded-md bg-primary-500/10 text-primary-400 border border-primary-500/20 cursor-pointer">
            <Folder size={16} />
            <span className="text-xs font-medium hidden md:block">Projects</span>
          </div>

          <div className="flex items-center gap-3 px-3 py-2 rounded-md text-gray-400 hover:bg-white/5 hover:text-gray-200 transition-colors cursor-pointer">
            <ImageIcon size={16} />
            <span className="text-xs font-medium hidden md:block">Library</span>
          </div>
          <div className="flex items-center gap-3 px-3 py-2 rounded-md text-gray-400 hover:bg-white/5 hover:text-gray-200 transition-colors cursor-pointer">
            <FileText size={16} />
            <span className="text-xs font-medium hidden md:block">Guides</span>
          </div>
        </div>

        <div className="mt-8 space-y-1 px-3 hidden md:block">
          <p className="px-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-2">Recent</p>
          <div className="flex items-center gap-2 px-3 py-1.5 text-gray-400 hover:text-white cursor-pointer text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></span>
            Cyberpunk City
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 text-gray-400 hover:text-white cursor-pointer text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
            Product Ads
          </div>
        </div>
      </div>

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex-1 bg-[#09090b] flex flex-col relative overflow-hidden">

        {/* Grid Pattern Background inside App */}
        <div className="absolute inset-0 bg-grid-white/[0.02] pointer-events-none"></div>

        {/* Header */}
        <div className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-[#09090b]/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>Projects</span>
            <span>/</span>
            <span className="text-white font-medium flex items-center gap-2">
              Cyberpunk City
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] border border-white/5">v2.0</span>
            </span>
          </div>
          <button className="bg-white text-black hover:bg-gray-200 text-xs font-bold px-3 py-1.5 rounded flex items-center gap-2 transition-colors">
            <Plus size={14} />
            <span className="hidden sm:inline">New Generation</span>
          </button>
        </div>

        {/* Grid Content */}
        <div className="p-6 overflow-y-auto custom-scrollbar relative z-10">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <AssetCard title="Neon Street v2" type="IMG" date="Just now" status="ready" image={assets.features.styleTransfer.cyberpunk.main} />
            <AssetCard title="Rain Effect 01" type="VID" date="Processing" status="processing" />
            <AssetCard title="Character Base" type="IMG" date="1h ago" status="ready" image={assets.features.styleTransfer.comic.main} />
            <AssetCard title="Upscale Test" type="IMG" date="1h ago" status="ready" image={assets.features.styleTransfer.vanGogh.main} />
            <AssetCard title="Background Ref" type="IMG" date="3h ago" status="ready" image={assets.features.upscale.before} />
            <AssetCard title="Promo Final" type="VID" date="1d ago" status="ready" image={assets.features.ads.ad1.thumb} />
          </div>
        </div>

        {/* Floating Toast Notification */}
        <div className="absolute bottom-6 right-6 bg-[#18181b] border border-white/10 p-3 rounded-lg shadow-2xl flex items-center gap-3 animate-fade-in-up">
          <div className="bg-green-500/20 text-green-400 p-1 rounded-full">
            <Clock size={14} />
          </div>
          <div>
            <p className="text-white text-xs font-bold">Queue Finished</p>
            <p className="text-gray-500 text-[10px]">Neon_Street_v2.png saved</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const WorkflowSection = () => {
  const { t } = useTranslation('landing');

  return (
    <section className="py-24 bg-background-primary overflow-hidden relative">

      {/* Background Ambience: Grid estructural para "orden" */}
      <div className="absolute inset-0 w-full h-full bg-grid-black/[0.02] dark:bg-grid-white/[0.02] pointer-events-none" />

      <div className="container mx-auto px-5 relative z-10">
        <div className="flex flex-col lg:flex-row items-center gap-16">

          {/* TEXT CONTENT (Left) */}
          <div className="w-full lg:w-5/12 order-2 lg:order-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 mb-6 text-primary-600 dark:text-primary-400">
              <Folder size={14} />
              <span className="text-xs font-bold uppercase tracking-wider">
                Workflow & Management
              </span>
            </div>

            <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-6 font-sans leading-tight">
              Your Personal <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-500">
                Creative Studio
              </span>
            </h2>
            <p className="text-lg text-text-secondary mb-8 leading-relaxed">
              Stop drowning in a sea of random files. Our workspace is built for professionals: organize generations into <strong>Projects</strong>, track your history, and manage your asset library efficiently.
            </p>

            <ul className="space-y-6 border-l border-border pl-6 relative">
              {/* Línea de tiempo decorativa */}
              <div className="absolute top-0 bottom-0 left-[-1px] w-[2px] bg-gradient-to-b from-primary-500 via-transparent to-transparent"></div>

              {[
                { title: 'Project Organization', desc: 'Group assets by campaign or client.' },
                { title: 'Cloud Library', desc: 'Auto-save every generation securely.' },
                { title: 'History Tracking', desc: 'Never lose a prompt or seed again.' }
              ].map((item, i) => (
                <li key={i} className="relative group">
                  <h4 className="text-text-primary font-bold text-lg group-hover:text-primary-500 transition-colors cursor-default">{item.title}</h4>
                  <p className="text-sm text-text-secondary mt-1">{item.desc}</p>
                </li>
              ))}
            </ul>
          </div>

          {/* VISUAL MOCKUP (Right) */}
          <div className="w-full lg:w-7/12 order-1 lg:order-2">
            <div className="relative group">
              {/* Glow Effect detrás del dashboard */}
              <div className="absolute -inset-1 bg-gradient-to-r from-primary-500 to-purple-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-1000 group-hover:duration-200"></div>
              <DashboardMockup />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default WorkflowSection;