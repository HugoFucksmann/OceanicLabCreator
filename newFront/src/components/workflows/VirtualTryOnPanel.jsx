
import React, { useState, useEffect } from 'react';
import { Upload, Shirt, X, Plus } from 'lucide-react';
import { useImageSelection } from '../../hooks/useImageSelection';

export const VirtualTryOnPanel = ({ mainImage, onDataChange }) => {
    const [garments, setGarments] = useState([]);
    const { selectImage } = useImageSelection();

    useEffect(() => {
        onDataChange({ garments });
    }, [garments, onDataChange]);

    const handleAddGarment = () => {
        selectImage((croppedUrl) => {
            setGarments(prev => [...prev, { id: Date.now() + Math.random(), src: croppedUrl }]);
        });
    };

    const removeGarment = (id) => {
        setGarments(prev => prev.filter(g => g.id !== id));
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-text-secondary uppercase tracking-widest">Prendas Seleccionadas</label>
                    <span className="text-[10px] text-neutral-600">{garments.length} prendas</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    {garments.map((garment) => (
                        <div key={garment.id} className="relative aspect-[3/4] bg-background-primary border border-border rounded-xl overflow-hidden group">
                            <img src={garment.src} alt="Prenda" className="w-full h-full object-cover" />
                            <button
                                onClick={() => removeGarment(garment.id)}
                                className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-red-500/80 text-white rounded-lg backdrop-blur-md transition-colors opacity-0 group-hover:opacity-100"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ))}

                    <button
                        onClick={handleAddGarment}
                        className="aspect-[3/4] bg-background-secondary/50 border-2 border-dashed border-border hover:border-primary-500/50 hover:bg-background-secondary rounded-xl flex flex-col items-center justify-center gap-2 transition-all group"
                    >
                        <div className="w-10 h-10 rounded-full bg-neutral-800 flex items-center justify-center group-hover:scale-110 transition-transform group-hover:bg-primary-500/20">
                            <Plus size={20} className="text-text-secondary group-hover:text-primary-400" />
                        </div>
                        <span className="text-xs text-text-secondary font-medium group-hover:text-neutral-300">Añadir Prenda</span>
                    </button>
                </div>

                <p className="text-[10px] text-text-secondary leading-relaxed mt-2">
                    Sube todas las prendas que quieras probar. Puedes usar imágenes de tu librería o subir nuevas.
                </p>
            </div>

            <div className="space-y-3">
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest">Instrucciones Adicionales</label>
                <textarea
                    className="w-full bg-background-primary border border-border rounded-xl p-3 text-xs text-neutral-300 focus:border-primary-500 focus:outline-none resize-none h-24 placeholder:text-neutral-700"
                    placeholder="Ej: Camisa por dentro del pantalón, mangas arremangadas..."
                />
            </div>
        </div>
    );
};
