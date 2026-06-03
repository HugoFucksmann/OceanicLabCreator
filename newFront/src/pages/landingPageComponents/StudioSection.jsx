import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { assets } from '../../lib/assets';
import { Sliders, Eraser, Maximize2, Check, Download, Layers, Wand2 } from 'lucide-react';

// --- Slider Simulado ---
const AutoSlider = ({ label, value, min, max, unit = '' }) => (
    <div className="space-y-1.5 mb-3">
        <div className="flex justify-between items-center text-[10px]">
            <span className="text-neutral-400 font-medium tracking-wide uppercase">{label}</span>
            <span className="text-primary-400 font-mono bg-primary-900/20 px-1.5 py-0.5 rounded">{Math.round(value)}{unit}</span>
        </div>
        <div className="relative w-full h-1 bg-neutral-800 rounded-full overflow-hidden">
            <div
                className="absolute top-0 left-0 h-full bg-primary-500 transition-all duration-75 ease-linear shadow-[0_0_8px_rgba(6,182,212,0.6)]"
                style={{ width: `${((value - min) / (max - min)) * 100}%` }}
            />
        </div>
    </div>
);

const StudioSection = () => {
    const { t } = useTranslation('landing');

    const [brightness, setBrightness] = useState(100);
    const [contrast, setContrast] = useState(100);
    const [activeFeature, setActiveFeature] = useState(0);

    // Ciclo de animación del slider
    useEffect(() => {
        let direction = 1;
        const interval = setInterval(() => {
            setBrightness(prev => {
                if (prev >= 120) direction = -1;
                if (prev <= 95) direction = 1;
                return prev + (0.15 * direction);
            });
            setContrast(prev => 100 + ((brightness - 100) * 1.2));
        }, 16);
        return () => clearInterval(interval);
    }, [brightness]);

    const features = [
        {
            id: 'tune',
            icon: Sliders,
            title: t('studio.tune.title', 'Professional Tuning'),
            desc: t('studio.tune.desc', 'Adjust lighting, color grading, and tone mapping.')
        },
        {
            id: 'remove',
            icon: Eraser,
            title: t('studio.remove.title', 'Magic Eraser'),
            desc: t('studio.remove.desc', 'Remove unwanted objects with segmentation models.')
        },
        {
            id: 'layers',
            icon: Layers,
            title: t('studio.layers.title', 'Layer Editing'),
            desc: t('studio.layers.desc', 'Non-destructive editing with layer support.')
        },
    ];

    return (
        <section className="py-24 bg-background-secondary relative overflow-hidden border-t border-border/50">

            {/* Background Decor: Luz lateral */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1/2 h-full bg-gradient-to-l from-primary-900/5 to-transparent pointer-events-none" />

            <div className="container mx-auto px-5 relative z-10">
                <div className="flex flex-col lg:flex-row gap-16 items-center">

                    {/* LEFT: CONTENT & FEATURES */}
                    <div className="w-full lg:w-5/12 space-y-8">
                        <div>
                            <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4 font-sans leading-tight">
                                {t('studio.title', 'The AI Darkroom')}
                            </h2>
                            <p className="text-lg text-text-secondary leading-relaxed">
                                {t('studio.subtitle', 'Generation is just the start. Refine, correct, and perfect your assets with our integrated professional studio tools.')}
                            </p>
                        </div>

                        <div className="space-y-4">
                            {features.map((feat, index) => (
                                <div
                                    key={feat.id}
                                    onMouseEnter={() => setActiveFeature(index)}
                                    className={`p-4 rounded-xl border transition-all duration-300 cursor-default flex gap-4 ${activeFeature === index
                                            ? 'bg-background-primary border-primary-500/30 shadow-lg translate-x-2'
                                            : 'bg-transparent border-transparent hover:bg-background-primary/50'
                                        }`}
                                >
                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${activeFeature === index ? 'bg-primary-500/10 text-primary-500' : 'bg-neutral-100 dark:bg-neutral-800 text-text-secondary'
                                        }`}>
                                        <feat.icon size={20} />
                                    </div>
                                    <div>
                                        <h4 className={`font-bold mb-1 transition-colors ${activeFeature === index ? 'text-text-primary' : 'text-text-secondary'}`}>
                                            {feat.title}
                                        </h4>
                                        <p className="text-sm text-text-tertiary">{feat.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* RIGHT: LIVE EDITOR MOCKUP */}
                    <div className="w-full lg:w-7/12">
                        {/* Contenedor estilo ventana de App (Siempre oscuro para look "Pro") */}
                        <div className="relative rounded-xl bg-[#1e1e20] border border-white/10 shadow-2xl overflow-hidden aspect-[16/10] group ring-1 ring-black/50">

                            {/* Fake Header */}
                            <div className="h-10 bg-[#252528] border-b border-white/5 flex items-center justify-between px-4">
                                <div className="flex gap-1.5">
                                    <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]"></div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-[#febc2e]"></div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-[#28c840]"></div>
                                </div>
                                <span className="text-[10px] font-mono text-neutral-500 opacity-50">studio_v2.0.exe</span>
                                <div className="flex gap-2 text-neutral-500">
                                    <Download size={12} />
                                </div>
                            </div>

                            <div className="flex h-full pb-10">
                                {/* Sidebar Tools */}
                                <div className="w-12 border-r border-white/5 bg-[#252528] flex flex-col items-center py-4 gap-3">
                                    {features.map((f, i) => (
                                        <div key={i} className={`p-1.5 rounded-md transition-all ${activeFeature === i ? 'text-primary-400 bg-white/5' : 'text-neutral-500 hover:text-neutral-300'}`}>
                                            <f.icon size={16} />
                                        </div>
                                    ))}
                                    <div className="mt-auto mb-4 w-6 h-6 rounded-full border border-white/10 bg-gradient-to-tr from-primary-500 to-purple-500"></div>
                                </div>

                                {/* Main Canvas */}
                                <div className="flex-1 relative bg-[#18181b] overflow-hidden flex items-center justify-center p-8">
                                    {/* Imagen editada */}
                                    <img
                                        src={assets.features.styleTransfer.cyberpunk.main}
                                        alt="Editing"
                                        className="w-full h-full object-contain shadow-2xl transition-all duration-75 will-change-[filter]"
                                        style={{
                                            filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                                            transform: 'scale(0.92)'
                                        }}
                                    />

                                    {/* Overlay de Guias (Grid) */}
                                    <div className="absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:40px_40px]"></div>
                                </div>

                                {/* Right Panel (Controls) */}
                                <div className="w-60 bg-[#1e1e20] border-l border-white/5 p-4 flex flex-col">
                                    <div className="mb-6 flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">Adjustments</span>
                                        <Wand2 size={12} className="text-primary-400" />
                                    </div>

                                    <div className="space-y-4">
                                        <AutoSlider label="Exposure" value={brightness} min={50} max={150} unit="%" />
                                        <AutoSlider label="Contrast" value={contrast} min={50} max={150} unit="%" />
                                        <AutoSlider label="Vibrance" value={110} min={0} max={200} unit="%" />
                                        <AutoSlider label="Highlights" value={-15} min={-100} max={100} />
                                    </div>

                                    {/* Botón de acción simulado */}
                                    <div className="mt-auto">
                                        <button className="w-full py-2 rounded bg-primary-600 text-[10px] font-bold text-white hover:bg-primary-500 transition-colors">
                                            Apply Changes
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Floating Badge */}
                        <div className="absolute -bottom-6 -right-6 bg-background-primary text-text-primary border border-border px-4 py-2 rounded-lg shadow-xl transform rotate-3 flex items-center gap-2 animate-bounce-slow z-20">
                            <div className="bg-green-500/20 p-1 rounded-full">
                                <Check size={14} className="text-green-500" strokeWidth={3} />
                            </div>
                            <span className="font-bold text-xs">Real-time Preview</span>
                        </div>
                    </div>

                </div>
            </div>
            <style>{`
        @keyframes bounce-slow {
            0%, 100% { transform: translateY(0) rotate(3deg); }
            50% { transform: translateY(-8px) rotate(3deg); }
        }
        .animate-bounce-slow { animation: bounce-slow 4s infinite ease-in-out; }
      `}</style>
        </section>
    );
};

export default StudioSection;