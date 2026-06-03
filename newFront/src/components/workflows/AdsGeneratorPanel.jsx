import React, { useState, useEffect } from 'react';
import { LayoutTemplate, Sparkles, Check } from 'lucide-react';

export const AdsGeneratorPanel = ({ mainImage, onDataChange }) => {
    const [prompt, setPrompt] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState(null);

    // Emit data changes to parent
    useEffect(() => {
        onDataChange({ prompt });
    }, [prompt, onDataChange]);

    const templates = [
        {
            id: 'minimal_studio',
            label: 'Estudio Minimalista',
            image: 'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=300&q=80',
            prePrompt: 'Fotografía de producto profesional en estudio minimalista, fondo blanco infinito, iluminación suave difusa, sombras suaves, alta resolución, 8k.'
        },
        {
            id: 'nature_podium',
            label: 'Podio Natural',
            image: 'https://images.unsplash.com/photo-1615486511484-92e59050893f?auto=format&fit=crop&w=300&q=80',
            prePrompt: 'Producto colocado sobre un podio de piedra natural rodeado de hojas tropicales y musgo, luz solar filtrada, bokeh suave, atmósfera fresca y orgánica.'
        },
        {
            id: 'neon_cyberpunk',
            label: 'Neón Urbano',
            image: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=300&q=80',
            prePrompt: 'Estilo cyberpunk futurista, luces de neón azul y rosa reflejadas en superficie mojada, ambiente nocturno urbano, alto contraste, cinematográfico.'
        },
        {
            id: 'luxury_gold',
            label: 'Lujo Dorado',
            image: 'https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=300&q=80',
            prePrompt: 'Ambiente de lujo sofisticado, detalles en oro y mármol negro, iluminación dramática elegante, reflejos brillantes, estilo premium.'
        },
        {
            id: 'kitchen_lifestyle',
            label: 'Cocina Moderna',
            image: 'https://images.unsplash.com/photo-1556910103-1c02745a30bf?auto=format&fit=crop&w=300&q=80',
            prePrompt: 'Situado en una encimera de cocina moderna y luminosa, ingredientes frescos alrededor, luz natural de ventana, estilo de vida hogareño y acogedor.'
        },
        {
            id: 'water_splash',
            label: 'Explosión de Agua',
            image: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=300&q=80',
            prePrompt: 'Fotografía de alta velocidad, producto atravesando una explosión de agua cristalina, gotas congeladas en el aire, iluminación fresca y dinámica, fondo azul degradado.'
        },
    ];

    const handleTemplateSelect = (tpl) => {
        setSelectedTemplate(tpl.id);
        setPrompt(tpl.prePrompt);
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500 pb-20">

            {/* Templates Grid */}
            <div className="space-y-3">
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest flex items-center gap-2">
                    <LayoutTemplate size={12} />
                    Plantillas de Escenario
                </label>
                <div className="grid grid-cols-2 gap-3">
                    {templates.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => handleTemplateSelect(t)}
                            className={`group relative aspect-square rounded-xl overflow-hidden border transition-all ${selectedTemplate === t.id
                                ? 'border-primary-500 ring-1 ring-primary-500 shadow-lg shadow-primary-900/20'
                                : 'border-border hover:border-neutral-600'
                                }`}
                        >
                            <img src={t.image} alt={t.label} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                            <div className="absolute bottom-0 left-0 right-0 p-3">
                                <span className={`text-xs font-medium block ${selectedTemplate === t.id ? 'text-primary-100' : 'text-neutral-200'}`}>
                                    {t.label}
                                </span>
                            </div>

                            {selectedTemplate === t.id && (
                                <div className="absolute top-2 right-2 bg-primary-500 text-black rounded-full p-1 shadow-lg">
                                    <Check size={12} strokeWidth={3} />
                                </div>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* Prompt Input */}
            <div className="space-y-3">
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest flex items-center gap-2">
                    <Sparkles size={12} />
                    Prompt Personalizado
                </label>
                <div className="relative">
                    <textarea
                        value={prompt}
                        onChange={(e) => {
                            setPrompt(e.target.value);
                            if (selectedTemplate) setSelectedTemplate(null);
                        }}
                        className="w-full bg-background-primary border border-border rounded-xl p-3 text-xs text-neutral-300 focus:border-primary-500 focus:outline-none resize-none h-32 placeholder:text-neutral-700 leading-relaxed"
                        placeholder="Selecciona una plantilla arriba o describe tu propio escenario..."
                    />
                </div>
            </div>

        </div>
    );
};
