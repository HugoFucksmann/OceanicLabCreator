import React, { useState, useEffect } from 'react';
import { Upload, X, Palette } from 'lucide-react';
import { useImageSelection } from '../../hooks/useImageSelection';

export const HairSwapPanel = ({ mainImage, onDataChange }) => {
    const [hairRefImage, setHairRefImage] = useState(null);
    const [selectedColor, setSelectedColor] = useState(null);
    const { selectImage } = useImageSelection();

    useEffect(() => {
        onDataChange({ hairRefImage, selectedColor });
    }, [hairRefImage, selectedColor, onDataChange]);

    const hairColors = [
        { id: 'blonde', color: '#FFE082', label: 'Rubio' },
        { id: 'brown', color: '#795548', label: 'Castaño' },
        { id: 'black', color: '#212121', label: 'Negro' },
        { id: 'red', color: '#D32F2F', label: 'Pelirrojo' },
        { id: 'silver', color: '#9E9E9E', label: 'Plata' },
        { id: 'fantasy', color: '#E040FB', label: 'Fantasía' },
    ];

    const handleHairUpload = () => {
        selectImage((croppedUrl) => {
            setHairRefImage(croppedUrl);
            setSelectedColor(null); // Clear color if image uploaded
        });
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">

            {/* Hair Reference Upload */}
            <div className="space-y-3">
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest">Referencia de Estilo</label>

                <div className="relative w-full aspect-video bg-background-primary border-2 border-dashed border-border rounded-xl overflow-hidden group hover:border-primary-500/30 transition-colors">
                    {!hairRefImage ? (
                        <div
                            className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer"
                            onClick={handleHairUpload}
                        >
                            <div className="w-10 h-10 rounded-full bg-background-secondary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                <Upload size={18} className="text-text-secondary group-hover:text-primary-400" />
                            </div>
                            <span className="text-xs text-text-secondary font-medium">Subir Foto de Pelo</span>
                        </div>
                    ) : (
                        <>
                            <img src={hairRefImage} alt="Hair Ref" className="w-full h-full object-cover" />
                            <button
                                onClick={() => setHairRefImage(null)}
                                className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-red-500/80 text-white rounded-lg backdrop-blur-md transition-colors"
                            >
                                <X size={14} />
                            </button>
                        </>
                    )}
                </div>
                <p className="text-[10px] text-text-secondary">
                    Sube una foto con el corte o peinado que deseas transferir.
                </p>
            </div>

            <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-border"></div>
                <span className="flex-shrink-0 mx-4 text-neutral-600 text-[10px] font-medium uppercase">O elige un color</span>
                <div className="flex-grow border-t border-border"></div>
            </div>

            {/* Color Presets */}
            <div className="space-y-3">
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest">Color de Tinte</label>
                <div className="grid grid-cols-3 gap-3">
                    {hairColors.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => {
                                setSelectedColor(item.id);
                                setHairRefImage(null); // Clear image if color selected
                            }}
                            className={`relative p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${selectedColor === item.id
                                ? 'bg-neutral-800 border-primary-500 ring-1 ring-primary-500/50'
                                : 'bg-background-secondary border-border hover:border-neutral-700'
                                }`}
                        >
                            <div
                                className="w-8 h-8 rounded-full shadow-inner"
                                style={{ backgroundColor: item.color }}
                            />
                            <span className={`text-[10px] font-medium ${selectedColor === item.id ? 'text-primary-100' : 'text-text-secondary'}`}>
                                {item.label}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Editing Strength */}
            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-text-secondary uppercase tracking-widest">Intensidad</label>
                    <span className="text-[10px] text-primary-400 font-mono bg-primary-950/30 px-1.5 py-0.5 rounded">Alta</span>
                </div>
                <input
                    type="range"
                    className="w-full h-1 bg-neutral-800 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary-500"
                />
            </div>

        </div>
    );
};
