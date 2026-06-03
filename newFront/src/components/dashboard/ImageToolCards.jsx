import React, { useState } from 'react';
import { Edit, Palette, Move, Sliders, Eraser, Sparkles } from 'lucide-react';
import ImageEditorModal from '../modals/ImageEditorModal';
import { useAuthGuard } from '../../hooks/useAuthGuard';

const TOOL_CARDS = [
    {
        id: 'adjust',
        icon: Sliders,
        title: 'Ajustes',
        description: 'Brillo, contraste y más',
        gradient: 'from-blue-500/10 to-cyan-500/10',
        iconColor: 'text-blue-400',
        borderColor: 'border-blue-500/20',
        hoverGlow: 'hover:shadow-blue-500/20'
    },
    {
        id: 'draw',
        icon: Edit,
        title: 'Dibujar',
        description: 'Añade trazos creativos',
        gradient: 'from-purple-500/10 to-pink-500/10',
        iconColor: 'text-purple-400',
        borderColor: 'border-purple-500/20',
        hoverGlow: 'hover:shadow-purple-500/20'
    },
    {
        id: 'remove-bg',
        icon: Eraser,
        title: 'Quitar Fondo',
        description: 'IA automática',
        gradient: 'from-emerald-500/10 to-teal-500/10',
        iconColor: 'text-emerald-400',
        borderColor: 'border-emerald-500/20',
        hoverGlow: 'hover:shadow-emerald-500/20'
    },
    {
        id: 'resize',
        icon: Move,
        title: 'Redimensionar',
        description: 'Tamaño y aspecto',
        gradient: 'from-orange-500/10 to-red-500/10',
        iconColor: 'text-orange-400',
        borderColor: 'border-orange-500/20',
        hoverGlow: 'hover:shadow-orange-500/20'
    },
    {
        id: 'background',
        icon: Palette,
        title: 'Fondo',
        description: 'Cambia el fondo',
        gradient: 'from-pink-500/10 to-rose-500/10',
        iconColor: 'text-pink-400',
        borderColor: 'border-pink-500/20',
        hoverGlow: 'hover:shadow-pink-500/20'
    },
    {
        id: null,
        icon: Sparkles,
        title: 'Editor Completo',
        description: 'Todas las herramientas',
        gradient: 'from-cyan-500/10 to-blue-500/10',
        iconColor: 'text-cyan-400',
        borderColor: 'border-cyan-500/20',
        hoverGlow: 'hover:shadow-cyan-500/20',
        featured: true
    },
];

export const ImageToolCards = () => {
    const [showEditor, setShowEditor] = useState(false);
    const [selectedTool, setSelectedTool] = useState(null);
    const { guardAction } = useAuthGuard();

    const handleToolClick = (toolId) => {
        guardAction(() => {
            setSelectedTool(toolId);
            setShowEditor(true);
        });
    };

    return (
        <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
                {TOOL_CARDS.map((tool) => (
                    <button
                        key={tool.id || 'all'}
                        onClick={() => handleToolClick(tool.id)}
                        className={`group relative overflow-hidden rounded-xl border ${tool.borderColor} bg-gradient-to-br ${tool.gradient} p-4 md:p-5 transition-all duration-300 hover:scale-[1.02] ${tool.hoverGlow} hover:shadow-lg active:scale-[0.98] ${tool.featured ? 'sm:col-span-3 lg:col-span-2' : ''}`}
                    >
                        {/* Glow effect on hover */}
                        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                        {/* Featured badge */}
                        {tool.featured && (
                            <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/30 text-[9px] font-bold text-cyan-400 uppercase tracking-wider">
                                Popular
                            </div>
                        )}

                        {/* Content */}
                        <div className={`relative z-10 flex ${tool.featured ? 'flex-row items-center gap-4' : 'flex-col items-center text-center gap-2 md:gap-3'}`}>
                            <div className={`${tool.featured ? 'p-3' : 'p-2.5'} rounded-lg bg-zinc-900/50 border border-white/10 group-hover:border-white/20 transition-all duration-300 ${tool.iconColor}`}>
                                <tool.icon
                                    size={tool.featured ? 24 : 20}
                                    strokeWidth={1.5}
                                    className="group-hover:scale-110 transition-transform duration-300"
                                />
                            </div>

                            <div className={tool.featured ? 'flex-1 text-left' : ''}>
                                <h3 className={`${tool.featured ? 'text-base' : 'text-sm'} font-semibold text-zinc-100 mb-0.5`}>
                                    {tool.title}
                                </h3>
                                <p className="text-[10px] md:text-xs text-zinc-400 leading-tight">
                                    {tool.description}
                                </p>
                            </div>
                        </div>

                        {/* Shine effect */}
                        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                    </button>
                ))}
            </div>

            {/* Editor Modal */}
            {showEditor && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300"
                    onClick={(e) => {
                        // Close if clicking backdrop
                        if (e.target === e.currentTarget) {
                            setShowEditor(false);
                            setSelectedTool(null);
                        }
                    }}
                >
                    <div className="w-full h-full max-w-[1600px] max-h-[900px] animate-in zoom-in-95 duration-300">
                        <ImageEditorModal
                            onClose={() => {
                                setShowEditor(false);
                                setSelectedTool(null);
                            }}
                            initialTool={selectedTool}
                        />
                    </div>
                </div>
            )}
        </>
    );
};
