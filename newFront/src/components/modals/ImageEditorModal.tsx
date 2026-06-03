import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, Eraser, Brush, Maximize2, Sliders, Crop, 
  Download, X, RotateCw, Check, Undo2, Redo2, 
  ZoomIn, ZoomOut, Image as ImageIcon, ChevronLeft,
  Move, Layers, Monitor, Smartphone, Square, RefreshCcw,
  Save, Zap
} from 'lucide-react';

// --- Types ---

type ToolId = 'remove-bg' | 'draw' | 'resize' | 'adjust' | 'crop' | null;
type UpscaleFactor = 1 | 2 | 4;

interface ImageEditorProps {
  onClose?: () => void;
}

// --- Components ---

const RangeSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, unit = '', onChange }) => (
  <div className="group space-y-2">
    <div className="flex justify-between items-center text-xs">
      <span className="text-zinc-400 font-medium group-hover:text-zinc-300 transition-colors">{label}</span>
      <span className="text-cyan-400 font-mono bg-cyan-950/30 px-1.5 py-0.5 rounded text-[10px]">{value}{unit}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1 bg-zinc-800 rounded-full appearance-none cursor-pointer outline-none focus:bg-zinc-700
        [&::-webkit-slider-thumb]:appearance-none 
        [&::-webkit-slider-thumb]:w-3 
        [&::-webkit-slider-thumb]:h-3 
        [&::-webkit-slider-thumb]:rounded-full 
        [&::-webkit-slider-thumb]:bg-zinc-500
        [&::-webkit-slider-thumb]:hover:bg-cyan-400
        [&::-webkit-slider-thumb]:transition-all
        [&::-webkit-slider-thumb]:shadow-[0_0_0_2px_rgba(9,9,11,1)]"
    />
  </div>
);

const ToolButton: React.FC<{
  icon: React.ElementType;
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`group relative flex items-center h-10 w-full rounded-lg transition-all duration-300 overflow-hidden mb-1
      ${isActive 
        ? 'bg-gradient-to-r from-cyan-500/15 to-transparent' 
        : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/50'
      }`}
  >
    {/* Active Indicator (Laser Line) */}
    {isActive && (
      <div className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)] animate-in fade-in duration-300" />
    )}

    {/* Icon Container - Centered within the collapsed sidebar width (60px - 16px padding = 44px) */}
    <div className="min-w-[44px] h-full flex items-center justify-center relative z-10">
      <Icon 
        size={20} 
        strokeWidth={1.5} 
        className={`transition-all duration-300 ${
          isActive 
            ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)] scale-105' 
            : 'group-hover:scale-105'
        }`} 
      />
    </div>

    {/* Label - Expands on hover */}
    <span className={`text-xs font-medium whitespace-nowrap opacity-0 -translate-x-4 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 transition-all duration-300 delay-75 ${isActive ? 'text-cyan-100' : 'text-zinc-400'}`}>
      {label}
    </span>
  </button>
);

// --- Main Component ---

export default function ImageEditorModal({ onClose }: ImageEditorProps) {
  // State
  const [image, setImage] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<ToolId>(null);
  
  // Edit States
  const [brushSize, setBrushSize] = useState(20);
  const [brushColor, setBrushColor] = useState('#06b6d4');
  const [scale, setScale] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [blur, setBlur] = useState(0);
  const [viewZoom, setViewZoom] = useState(100);
  
  // Export State
  const [upscaleFactor, setUpscaleFactor] = useState<UpscaleFactor>(1);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tools Configuration
  const tools = [
    { id: 'adjust', icon: Sliders, label: 'Ajustes' },
    { id: 'crop', icon: Crop, label: 'Recortar' },
    { id: 'draw', icon: Brush, label: 'Dibujar' },
    { id: 'remove-bg', icon: Eraser, label: 'Fondo' },
    { id: 'resize', icon: Maximize2, label: 'Tamaño' },
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
            setImage(event.target.result as string);
            setSelectedTool('adjust'); // Default to adjust
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const resetEdits = () => {
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setBlur(0);
    setScale(100);
  };

  return (
    <div className="relative w-full h-full max-w-[1600px] max-h-[900px] bg-zinc-950 flex flex-col overflow-hidden shadow-2xl shadow-black ring-1 ring-zinc-800 rounded-xl md:rounded-2xl">
      
      {/* 1. Header Bar */}
      <header className="h-14 bg-zinc-900/80 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-4 lg:px-6 z-40 relative">
        <div className="flex items-center gap-4">
            {image && (
                <button 
                    onClick={() => setImage(null)}
                    className="flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors text-xs font-medium"
                >
                    <ChevronLeft size={14} />
                    Volver
                </button>
            )}
            <div className="h-4 w-px bg-zinc-800/50 hidden md:block" />
            <span className="text-zinc-200 font-semibold tracking-tight">Editor de Estudio</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-950/30 text-cyan-500 border border-cyan-900/50 font-medium">PRO</span>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
            {image && (
                <>
                    <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
                        <button className="p-1.5 text-zinc-400 hover:text-cyan-400 rounded-md hover:bg-zinc-800 transition-all">
                            <Undo2 size={16} />
                        </button>
                        <button className="p-1.5 text-zinc-400 hover:text-cyan-400 rounded-md hover:bg-zinc-800 transition-all">
                            <Redo2 size={16} />
                        </button>
                    </div>
                    <div className="w-px h-4 bg-zinc-800" />
                </>
            )}
            
            <button 
                onClick={onClose}
                className="p-2 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900 rounded-lg transition-colors"
            >
                <X size={18} />
            </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* 2. Canvas Area - Always visible */}
        <main className="absolute inset-0 z-0 bg-zinc-950 overflow-hidden flex flex-col">
            {!image ? (
                // Empty State
                <div className="absolute inset-0 flex items-center justify-center p-8">
                    <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="group relative cursor-pointer w-full max-w-md aspect-video rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 hover:bg-zinc-900/40 hover:border-cyan-500/30 transition-all duration-500 flex flex-col items-center justify-center overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        
                        <div className="relative z-10 p-4 rounded-full bg-zinc-900 border border-zinc-800 group-hover:border-cyan-500/50 group-hover:shadow-[0_0_30px_rgba(6,182,212,0.15)] transition-all duration-300 mb-6">
                            <Upload className="w-8 h-8 text-zinc-500 group-hover:text-cyan-400 transition-colors" />
                        </div>
                        <h3 className="text-zinc-300 font-medium text-lg mb-2">Sube una imagen</h3>
                        <p className="text-zinc-500 text-sm text-center max-w-[200px]">
                            Arrastra y suelta o haz clic para explorar tus archivos
                        </p>
                    </div>
                </div>
            ) : (
                // Image Canvas
                <div className="flex-1 flex items-center justify-center relative bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-opacity-5">
                    {/* View Controls - Centered in the available workspace (excluding panels) */}
                    <div 
                        className="absolute bottom-6 transition-all duration-300 z-20"
                        style={{
                            left: `calc(50% + 30px - ${selectedTool ? '160px' : '0px'})`, // Adjusted for 60px sidebar
                            transform: 'translateX(-50%)'
                        }}
                    >
                        <div className="bg-zinc-900/90 backdrop-blur-xl border border-white/10 p-1 rounded-full flex items-center gap-2 shadow-2xl">
                            <button 
                                onClick={() => setViewZoom(z => Math.max(10, z - 10))}
                                className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-zinc-200 transition-colors"
                            >
                                <ZoomOut size={14} />
                            </button>
                            <span className="text-xs font-mono w-12 text-center text-zinc-300">{viewZoom}%</span>
                            <button 
                                onClick={() => setViewZoom(z => Math.min(200, z + 10))}
                                className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-zinc-200 transition-colors"
                            >
                                <ZoomIn size={14} />
                            </button>
                        </div>
                    </div>

                    <div 
                        className="relative transition-all duration-300 ease-out will-change-transform"
                        style={{
                            transform: `scale(${viewZoom / 100})`,
                            marginLeft: '60px', // Adjusted for slimmer sidebar
                            marginRight: selectedTool ? '320px' : '0' // Offset for properties panel
                        }}
                    >
                        <img
                            src={image}
                            alt="Workplace"
                            className="max-w-full max-h-[70vh] object-contain shadow-2xl ring-1 ring-zinc-900/50"
                            style={{
                                transform: `rotate(${rotation}deg) scale(${scale / 100})`,
                                filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blur}px)`,
                            }}
                        />
                    </div>
                </div>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
        </main>

        {/* 3. Left Sidebar (Tools) - Slim Version */}
        {image && (
          <aside className="group/sidebar absolute left-0 top-0 bottom-0 z-30 flex flex-col bg-zinc-950/80 backdrop-blur-xl border-r border-white/5 w-[60px] hover:w-64 transition-[width] duration-500 cubic-bezier(0.32, 0.72, 0, 1) shadow-2xl p-2">
             
             {/* Tools List */}
             <div className="flex-1 flex flex-col gap-1 overflow-x-hidden pt-2">
                <p className="h-4 px-4 text-[9px] font-bold text-zinc-600 uppercase tracking-widest opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300 whitespace-nowrap overflow-hidden delay-100 mb-2">
                  Herramientas
                </p>
                {tools.map((tool) => (
                    <ToolButton
                        key={tool.id}
                        icon={tool.icon}
                        label={tool.label}
                        isActive={selectedTool === tool.id}
                        onClick={() => setSelectedTool(tool.id as ToolId)}
                    />
                ))}
             </div>
             
             {/* Bottom Actions */}
             <div className="pt-2 mt-2 border-t border-white/5">
                <button 
                    onClick={resetEdits}
                    className="group/btn relative flex items-center h-10 w-full rounded-lg hover:bg-zinc-800/50 text-zinc-500 hover:text-zinc-300 transition-all overflow-hidden"
                >
                    <div className="min-w-[44px] h-full flex items-center justify-center">
                        <RefreshCcw size={18} strokeWidth={1.5} className="group-hover/btn:-rotate-180 transition-transform duration-500" />
                    </div>
                    <span className="text-xs font-medium whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300 delay-75">
                        Resetear Todo
                    </span>
                </button>
             </div>
          </aside>
        )}

        {/* 4. Right Properties Panel */}
        {image && selectedTool && (
            <aside className="absolute right-0 top-0 bottom-0 w-80 bg-zinc-950/90 backdrop-blur-xl border-l border-white/5 flex flex-col z-30 transition-all duration-300 shadow-2xl">
                <div className="h-14 flex items-center justify-between px-4 border-b border-white/5">
                    <h3 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                        {tools.find(t => t.id === selectedTool)?.label}
                    </h3>
                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
                    
                    {/* Panel: Adjust */}
                    {selectedTool === 'adjust' && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="space-y-3">
                                <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Luz & Color</h4>
                                <RangeSlider label="Brillo" value={brightness} min={0} max={200} onChange={setBrightness} />
                                <RangeSlider label="Contraste" value={contrast} min={0} max={200} onChange={setContrast} />
                                <RangeSlider label="Saturación" value={saturation} min={0} max={200} onChange={setSaturation} />
                            </div>

                            <div className="w-full h-px bg-white/5" />

                            <div className="space-y-3">
                                <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Efectos</h4>
                                <RangeSlider label="Desenfoque" value={blur} min={0} max={20} unit="px" onChange={setBlur} />
                                <div className="pt-2">
                                    <label className="text-xs text-zinc-400 font-medium mb-2 block">Rotación</label>
                                    <div className="flex gap-2">
                                        <button onClick={() => setRotation(r => r - 90)} className="flex-1 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-md text-zinc-300 transition-all">
                                            <RotateCw className="w-4 h-4 mx-auto -scale-x-100" />
                                        </button>
                                        <button onClick={() => setRotation(r => r + 90)} className="flex-1 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-md text-zinc-300 transition-all">
                                            <RotateCw className="w-4 h-4 mx-auto" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Panel: Crop */}
                    {selectedTool === 'crop' && (
                         <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Relación de Aspecto</h4>
                            <div className="grid grid-cols-2 gap-2">
                                {[
                                    { label: 'Original', icon: ImageIcon },
                                    { label: '1:1', icon: Square },
                                    { label: '16:9', icon: Monitor },
                                    { label: '9:16', icon: Smartphone },
                                    { label: '4:3', icon: Layers },
                                    { label: 'Libre', icon: Move },
                                ].map((ratio) => (
                                    <button 
                                        key={ratio.label}
                                        className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-800 hover:border-cyan-500/50 hover:text-cyan-400 text-zinc-400 transition-all group"
                                    >
                                        <ratio.icon size={18} strokeWidth={1.5} className="group-hover:scale-110 transition-transform duration-300" />
                                        <span className="text-[10px] font-medium">{ratio.label}</span>
                                    </button>
                                ))}
                            </div>
                            <button className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium shadow-lg shadow-cyan-900/20 transition-all flex items-center justify-center gap-2">
                                <Check size={14} /> Aplicar Recorte
                            </button>
                         </div>
                    )}

                    {/* Panel: Draw */}
                    {selectedTool === 'draw' && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                             <div>
                                <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Color</h4>
                                <div className="grid grid-cols-5 gap-1.5">
                                    {['#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#ffffff', '#000000', '#71717a'].map(color => (
                                        <button
                                            key={color}
                                            onClick={() => setBrushColor(color)}
                                            className={`w-8 h-8 rounded-full border transition-transform hover:scale-110 relative ${brushColor === color ? 'border-zinc-200 ring-2 ring-cyan-500/20 ring-offset-2 ring-offset-zinc-900' : 'border-zinc-700'}`}
                                            style={{ backgroundColor: color }}
                                        >
                                            {brushColor === color && (
                                                <div className="absolute inset-0 flex items-center justify-center">
                                                    <div className="w-1.5 h-1.5 bg-white rounded-full shadow-sm" />
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                             </div>
                             <RangeSlider label="Tamaño del Pincel" value={brushSize} min={1} max={50} unit="px" onChange={setBrushSize} />
                             
                             <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800 flex items-center justify-center h-20">
                                <div 
                                    className="rounded-full transition-all duration-200"
                                    style={{ 
                                        width: brushSize, 
                                        height: brushSize, 
                                        backgroundColor: brushColor,
                                        boxShadow: '0 0 10px rgba(0,0,0,0.5)'
                                    }}
                                />
                             </div>
                        </div>
                    )}

                    {/* Panel: Resize */}
                    {selectedTool === 'resize' && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                             <RangeSlider label="Escala Global" value={scale} min={10} max={200} unit="%" onChange={setScale} />
                             
                             <div className="space-y-3">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Dimensiones</label>
                                <div className="flex items-center gap-3">
                                    <div className="relative flex-1">
                                        <input type="number" defaultValue={1920} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg py-1.5 pl-3 pr-8 text-xs text-zinc-200 focus:border-cyan-500 focus:outline-none" />
                                        <span className="absolute right-3 top-1.5 text-xs text-zinc-500">W</span>
                                    </div>
                                    <span className="text-zinc-600">×</span>
                                    <div className="relative flex-1">
                                        <input type="number" defaultValue={1080} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg py-1.5 pl-3 pr-8 text-xs text-zinc-200 focus:border-cyan-500 focus:outline-none" />
                                        <span className="absolute right-3 top-1.5 text-xs text-zinc-500">H</span>
                                    </div>
                                </div>
                             </div>
                        </div>
                    )}

                    {/* Panel: Remove BG */}
                    {selectedTool === 'remove-bg' && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 rounded-lg p-3">
                                <h4 className="text-cyan-400 font-medium text-xs mb-1">IA Auto Remove</h4>
                                <p className="text-zinc-500 text-[10px] mb-3">Elimina el fondo automáticamente usando inteligencia artificial.</p>
                                <button className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white rounded-md text-xs font-medium shadow-lg shadow-cyan-900/20 transition-all">
                                    Procesar Imagen
                                </button>
                            </div>
                            
                            <RangeSlider label="Tolerancia" value={50} min={0} max={100} onChange={() => {}} />
                            <RangeSlider label="Suavizado de bordes" value={20} min={0} max={100} onChange={() => {}} />
                        </div>
                    )}
                </div>

                {/* Footer: Export Options */}
                <div className="p-4 border-t border-white/5 bg-zinc-900/80 backdrop-blur-sm space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Upscale</span>
                        <div className="flex bg-zinc-950 rounded-md border border-white/10 p-0.5">
                            {[1, 2, 4].map((factor) => (
                                <button
                                    key={factor}
                                    onClick={() => setUpscaleFactor(factor as UpscaleFactor)}
                                    className={`px-3 py-0.5 text-[10px] font-bold rounded-sm transition-all ${
                                        upscaleFactor === factor 
                                        ? 'bg-zinc-800 text-zinc-100 shadow-sm' 
                                        : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                                >
                                    {factor}x
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button className="h-10 flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-cyan-400 rounded-lg transition-all group">
                            <ImageIcon size={16} />
                            <span className="text-xs font-medium">Guardar</span>
                        </button>
                        <button className="h-10 flex items-center justify-center gap-2 bg-zinc-100 hover:bg-white hover:scale-[1.02] active:scale-[0.98] text-black rounded-lg shadow-lg shadow-zinc-900/50 transition-all">
                            <Download size={16} />
                            <span className="text-xs font-bold">Descargar</span>
                        </button>
                    </div>
                </div>
            </aside>
        )}
      </div>
    </div>
  );
}