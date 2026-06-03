import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import ColorPicker from 'react-best-gradient-color-picker';
import {
    Upload, Eraser, Brush, Maximize2, Sliders, Crop,
    Download, X, RotateCw, Check, Undo2, Redo2,
    ZoomIn, ZoomOut, Image as ImageIcon, ChevronLeft,
    Move, Layers, Monitor, Smartphone, Square, RefreshCcw,
    Loader2
} from 'lucide-react';
import { Stage, Layer, Image as KonvaImage, Line, Rect, Transformer, Circle } from 'react-konva';
import Konva from 'konva';
import { useImageAdjustments } from '../../hooks/image-edit/useImageAdjustments';
import { useImageDraw } from '../../hooks/image-edit/useImageDraw';
import { useImageResize } from '../../hooks/image-edit/useImageResize';
import { useBackgroundRemoval } from '../../hooks/image-edit/useBackgroundRemoval';

// --- Components ---

const RangeSlider = ({ label, value, min, max, unit = '', onChange }) => (
    <div className="group space-y-2">
        <div className="flex justify-between items-center text-xs">
            <span className="text-zinc-400 font-medium group-hover:text-zinc-300 transition-colors">{label}</span>
            <span className="text-cyan-400 font-mono bg-cyan-950/30 px-1.5 py-0.5 rounded text-[10px]">{Math.round(value)}{unit}</span>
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

const ToolButton = ({ icon: Icon, label, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`group relative flex items-center h-10 w-full rounded-lg transition-all duration-300 overflow-hidden mb-1
      ${isActive
                ? 'bg-gradient-to-r from-cyan-500/15 to-transparent'
                : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/50'
            }`}
    >
        {isActive && (
            <div className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)] animate-in fade-in duration-300" />
        )}
        <div className="min-w-[44px] h-full flex items-center justify-center relative z-10">
            <Icon
                size={20}
                strokeWidth={1.5}
                className={`transition-all duration-300 ${isActive
                    ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)] scale-105'
                    : 'group-hover:scale-105'
                    }`}
            />
        </div>
        <span className={`text-xs font-medium whitespace-nowrap opacity-0 -translate-x-4 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 transition-all duration-300 delay-75 ${isActive ? 'text-cyan-100' : 'text-zinc-400'}`}>
            {label}
        </span>
    </button>
);

// --- Main Component ---

export default function ImageEditor({ onClose, initialImage = null, initialTool = null }) {
    // Image state
    const [imageSrc, setImageSrc] = useState(initialImage);
    const [konvaImage, setKonvaImage] = useState(null);
    const [selectedTool, setSelectedTool] = useState(initialTool || null);

    // Stage state
    const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
    const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [viewZoom, setViewZoom] = useState(100);
    const [upscaleFactor, setUpscaleFactor] = useState(1);

    // New States
    const [backgroundColor, setBackgroundColor] = useState('transparent');
    const [cursorPos, setCursorPos] = useState(null);
    const [imageOffset, setImageOffset] = useState({ x: 0, y: 0 }); // To track image movement during crop

    // Refs
    const stageRef = useRef(null);
    const layerRef = useRef(null);
    const imageNodeRef = useRef(null);
    const containerRef = useRef(null);
    const fileInputRef = useRef(null);

    // Hooks
    const adjustments = useImageAdjustments();
    const drawing = useImageDraw();
    const resize = useImageResize();
    const bgRemoval = useBackgroundRemoval();

    // Load Image
    useEffect(() => {
        if (imageSrc) {
            const img = new window.Image();
            img.src = imageSrc;
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                setKonvaImage(img);
                setImageSize({ width: img.width, height: img.height });
                setImageOffset({ x: 0, y: 0 }); // Reset offset
            };
        } else {
            setKonvaImage(null);
        }
    }, [imageSrc]);

    // Handle Resize Observer & Initial Fit
    useEffect(() => {
        if (!containerRef.current) return;

        const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                setStageSize({ width, height });

                if (konvaImage) {
                    fitImageToContainer(konvaImage.width, konvaImage.height, width, height);
                }
            }
        });

        resizeObserver.observe(containerRef.current);
        return () => resizeObserver.disconnect();
    }, [konvaImage, selectedTool]); // Re-fit when tool changes (sidebar appears/disappears)

    // Fit Image Logic - Dynamic Centering
    const fitImageToContainer = (imgW, imgH, contW, contH) => {
        // Calculate available space based on open panels
        const leftSidebarWidth = imageSrc ? 64 : 0;
        const rightPanelWidth = selectedTool ? 320 : 0;

        const availableW = contW - leftSidebarWidth - rightPanelWidth - 40; // 40px padding
        const availableH = contH - 40;

        // Calculate scale to fit
        const scaleW = availableW / imgW;
        const scaleH = availableH / imgH;
        const newScale = Math.min(scaleW, scaleH, 1);

        // Calculate center position relative to the full container
        // Center X = LeftSidebar + (AvailableWidth / 2) - (ImageWidth * Scale / 2)
        // But Stage X is the offset.

        // Visual Center X of the available area
        const visualCenterX = leftSidebarWidth + (contW - leftSidebarWidth - rightPanelWidth) / 2;
        const visualCenterY = contH / 2;

        const stageX = visualCenterX - (imgW * newScale) / 2;
        const stageY = visualCenterY - (imgH * newScale) / 2;

        setScale(newScale);
        setPosition({ x: stageX, y: stageY });
        setViewZoom(Math.round(newScale * 100));
    };

    // Zoom Handler
    const handleZoom = (newZoom) => {
        const z = Math.max(10, Math.min(200, newZoom));
        setViewZoom(z);
        const newScale = z / 100;

        const stage = stageRef.current;
        if (stage) {
            const oldScale = stage.scaleX();
            const center = {
                x: stage.width() / 2,
                y: stage.height() / 2,
            };

            const relatedTo = {
                x: (center.x - stage.x()) / oldScale,
                y: (center.y - stage.y()) / oldScale,
            };

            const newPos = {
                x: center.x - relatedTo.x * newScale,
                y: center.y - relatedTo.y * newScale,
            };

            setScale(newScale);
            setPosition(newPos);
        }
    };

    // Apply Filters Effect
    useEffect(() => {
        if (imageNodeRef.current) {
            const node = imageNodeRef.current;
            node.cache();
            node.filters([
                Konva.Filters.Brighten,
                Konva.Filters.Contrast,
                Konva.Filters.HSV,
                Konva.Filters.Blur,
            ]);

            node.brightness(adjustments.adjustments.brightness / 100);
            node.contrast(adjustments.adjustments.contrast);
            node.saturation(adjustments.adjustments.saturation / 50);
            node.hue(adjustments.adjustments.hue);
            node.blurRadius(adjustments.adjustments.blur);

            node.getLayer().batchDraw();
        }
    }, [adjustments.adjustments, konvaImage, bgRemoval.hasTransparentBg]);

    // Drawing Logic
    const handleMouseDown = (e) => {
        if (selectedTool !== 'draw') return;
        const stage = e.target.getStage();
        const point = stage.getRelativePointerPosition();
        drawing.startDrawing(point);
    };

    const handleMouseMove = (e) => {
        const stage = e.target.getStage();
        const point = stage.getRelativePointerPosition();

        if (selectedTool === 'draw') {
            setCursorPos(point);
        }

        if (selectedTool !== 'draw') return;
        drawing.continueDrawing(point);
    };

    const handleMouseUp = () => {
        if (selectedTool !== 'draw') return;
        drawing.stopDrawing();
    };

    const handleMouseLeave = () => {
        setCursorPos(null);
        if (selectedTool === 'draw') {
            drawing.stopDrawing();
        }
    };

    // Background Removal
    const handleRemoveBackground = async () => {
        if (konvaImage) {
            await bgRemoval.processBackgroundRemoval(konvaImage);
        }
    };

    // Image Drag Handler (for Resize/Crop)
    const handleImageDragEnd = (e) => {
        setImageOffset({ x: e.target.x(), y: e.target.y() });
    };

    // Export Logic
    const handleExport = async () => {
        if (!stageRef.current) return;

        // Create temp canvas to handle background color properly
        // Konva stage background is transparent by default

        const pixelRatio = upscaleFactor / scale;

        const dataUrl = stageRef.current.toDataURL({
            pixelRatio: pixelRatio,
            mimeType: 'image/png',
            // If we want to export with background color, we might need to ensure the background rect is visible
        });

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `edited-${Date.now()}.png`;
        link.click();
    };

    const resetAll = useCallback(() => {
        adjustments.resetAdjustments();
        resize.resetTransform();
        drawing.clearLines();
        setBackgroundColor('transparent');
        if (bgRemoval.cancelRemoval) bgRemoval.cancelRemoval();

        if (konvaImage && containerRef.current) {
            fitImageToContainer(konvaImage.width, konvaImage.height, containerRef.current.offsetWidth, containerRef.current.offsetHeight);
        }
    }, [adjustments, resize, drawing, bgRemoval, konvaImage]);

    const handleImageUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            resetAll();
            const reader = new FileReader();
            reader.onload = (event) => {
                if (event.target?.result) {
                    setImageSrc(event.target.result);
                    setSelectedTool('adjust');
                }
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    // Tools
    const tools = [
        { id: 'adjust', icon: Sliders, label: 'Ajustes' },
        { id: 'draw', icon: Brush, label: 'Dibujar' },
        { id: 'remove-bg', icon: Eraser, label: 'Fondo' },
        { id: 'resize', icon: Maximize2, label: 'Tamaño' },
    ];

    return (
        <div className="relative w-full h-full max-w-[1600px] max-h-[900px] bg-zinc-950 flex flex-col overflow-hidden shadow-2xl shadow-black ring-1 ring-zinc-800 rounded-xl md:rounded-2xl">

            {/* Header Bar */}
            <header className="h-14 bg-zinc-900/80 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-4 lg:px-6 z-40 relative">
                <div className="flex items-center gap-4">
                    {imageSrc && (
                        <button
                            onClick={() => {
                                setImageSrc(null);
                                setKonvaImage(null);
                                resetAll();
                            }}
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
                    {imageSrc && (
                        <>
                            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
                                <button
                                    onClick={drawing.undo}
                                    disabled={!drawing.hasLines}
                                    className="p-1.5 text-zinc-400 hover:text-cyan-400 rounded-md hover:bg-zinc-800 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    <Undo2 size={16} />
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

                {/* Canvas Area */}
                <main className="absolute inset-0 z-0 bg-zinc-950 overflow-hidden flex flex-col" ref={containerRef}>
                    {!imageSrc ? (
                        <div className="absolute inset-0 flex items-center justify-center p-8">
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="group relative cursor-pointer w-full max-w-md aspect-video rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 hover:bg-zinc-900/40 hover:border-cyan-500/30 transition-all flex flex-col items-center justify-center"
                            >
                                <Upload className="w-8 h-8 text-zinc-500 group-hover:text-cyan-400 mb-4" />
                                <h3 className="text-zinc-300 font-medium">Sube una imagen</h3>
                            </div>
                        </div>
                    ) : (
                        <>
                            <Stage
                                ref={stageRef}
                                width={stageSize.width}
                                height={stageSize.height}
                                scaleX={scale}
                                scaleY={scale}
                                x={position.x}
                                y={position.y}
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={handleMouseLeave}
                                onTouchStart={handleMouseDown}
                                onTouchMove={handleMouseMove}
                                onTouchEnd={handleMouseUp}
                                className={`bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-opacity-5 ${selectedTool === 'draw' ? 'cursor-none' : 'cursor-default'}`}
                            >
                                <Layer ref={layerRef}>
                                    {/* Background Color Layer */}
                                    {backgroundColor !== 'transparent' && (
                                        <Rect
                                            x={0}
                                            y={0}
                                            width={imageSize.width}
                                            height={imageSize.height}
                                            fill={backgroundColor}
                                        />
                                    )}

                                    {/* Main Image */}
                                    {konvaImage && !bgRemoval.hasTransparentBg && (
                                        <KonvaImage
                                            image={konvaImage}
                                            ref={imageNodeRef}
                                            // Apply Resize Scale & Rotation
                                            scaleX={resize.scale / 100}
                                            scaleY={resize.scale / 100}
                                            rotation={resize.rotation}
                                            // Center rotation and positioning
                                            offsetX={konvaImage.width / 2}
                                            offsetY={konvaImage.height / 2}
                                            x={(konvaImage.width / 2) + imageOffset.x}
                                            y={(konvaImage.height / 2) + imageOffset.y}

                                            draggable={selectedTool === 'resize'}
                                            onDragEnd={handleImageDragEnd}
                                        />
                                    )}

                                    {/* Transparent BG Image */}
                                    {bgRemoval.hasTransparentBg && (
                                        <KonvaImage
                                            image={(() => {
                                                const img = new window.Image();
                                                img.src = bgRemoval.transparentUrl;
                                                return img;
                                            })()}
                                            ref={imageNodeRef}
                                            scaleX={resize.scale / 100}
                                            scaleY={resize.scale / 100}
                                            rotation={resize.rotation}
                                            offsetX={konvaImage.width / 2}
                                            offsetY={konvaImage.height / 2}
                                            x={(konvaImage.width / 2) + imageOffset.x}
                                            y={(konvaImage.height / 2) + imageOffset.y}

                                            draggable={selectedTool === 'resize'}
                                            onDragEnd={handleImageDragEnd}
                                        />
                                    )}

                                    {/* Drawings */}
                                    {drawing.lines.map((line, i) => (
                                        <Line
                                            key={i}
                                            points={line.points}
                                            stroke={line.stroke}
                                            strokeWidth={line.strokeWidth}
                                            tension={0.5}
                                            lineCap="round"
                                            lineJoin="round"
                                        />
                                    ))}

                                    {/* Resize Preview Overlay */}
                                    {selectedTool === 'resize' && konvaImage && (
                                        <Rect
                                            x={(konvaImage.width / 2) - (resize.dimensions.width / 2)}
                                            y={(konvaImage.height / 2) - (resize.dimensions.height / 2)}
                                            width={resize.dimensions.width}
                                            height={resize.dimensions.height}
                                            stroke="#06b6d4"
                                            strokeWidth={2 / scale} // Keep stroke thin regardless of zoom
                                            dash={[10, 5]}
                                            listening={false}
                                        />
                                    )}

                                    {/* Brush Cursor */}
                                    {selectedTool === 'draw' && cursorPos && (
                                        <Circle
                                            x={cursorPos.x}
                                            y={cursorPos.y}
                                            radius={drawing.brushSize / 2}
                                            stroke="white"
                                            strokeWidth={1 / scale}
                                            fill="rgba(255,255,255,0.2)"
                                            listening={false}
                                        />
                                    )}
                                </Layer>
                            </Stage>

                            {/* Zoom Controls Overlay */}
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20">
                                <div className="bg-zinc-900/90 backdrop-blur-xl border border-white/10 p-1 rounded-full flex items-center gap-2 shadow-2xl">
                                    <button
                                        onClick={() => handleZoom(viewZoom - 10)}
                                        className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-zinc-200 transition-colors"
                                    >
                                        <ZoomOut size={14} />
                                    </button>
                                    <span className="text-xs font-mono w-12 text-center text-zinc-300">{viewZoom}%</span>
                                    <button
                                        onClick={() => handleZoom(viewZoom + 10)}
                                        className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-zinc-200 transition-colors"
                                    >
                                        <ZoomIn size={14} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </main>

                {/* Sidebar Tools */}
                {imageSrc && (
                    <aside className="group/sidebar absolute left-0 top-0 bottom-0 z-30 flex flex-col bg-zinc-950/80 backdrop-blur-xl border-r border-white/5 w-[60px] hover:w-64 transition-[width] duration-300 p-2">
                        <div className="flex-1 flex flex-col gap-1 pt-2">
                            {tools.map((tool) => (
                                <ToolButton
                                    key={tool.id}
                                    icon={tool.icon}
                                    label={tool.label}
                                    isActive={selectedTool === tool.id}
                                    onClick={() => setSelectedTool(selectedTool === tool.id ? null : tool.id)}
                                />
                            ))}
                        </div>
                        <div className="pt-2 border-t border-white/5">
                            <button onClick={resetAll} className="flex items-center justify-center w-full h-10 text-zinc-500 hover:text-zinc-300">
                                <RefreshCcw size={18} />
                            </button>
                        </div>
                    </aside>
                )}

                {/* Properties Panel */}
                {imageSrc && selectedTool && (
                    <aside className="absolute right-0 top-0 bottom-0 w-80 bg-zinc-950/90 backdrop-blur-xl border-l border-white/5 flex flex-col z-30 p-4 overflow-y-auto">
                        <h3 className="text-sm font-medium text-zinc-200 mb-4 flex items-center gap-2">
                            {tools.find(t => t.id === selectedTool)?.label}
                        </h3>

                        {selectedTool === 'adjust' && (
                            <div className="space-y-4">
                                <RangeSlider label="Brillo" value={adjustments.adjustments.brightness} min={-100} max={100} onChange={(v) => adjustments.setAdjustment('brightness', v)} />
                                <RangeSlider label="Contraste" value={adjustments.adjustments.contrast} min={-100} max={100} onChange={(v) => adjustments.setAdjustment('contrast', v)} />
                                <RangeSlider label="Saturación" value={adjustments.adjustments.saturation} min={-100} max={100} onChange={(v) => adjustments.setAdjustment('saturation', v)} />
                                <RangeSlider label="Desenfoque" value={adjustments.adjustments.blur} min={0} max={40} onChange={(v) => adjustments.setAdjustment('blur', v)} />
                            </div>
                        )}

                        {selectedTool === 'draw' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-5 gap-2">
                                    {['#06b6d4', '#ef4444', '#22c55e', '#eab308', '#ffffff'].map(color => (
                                        <button
                                            key={color}
                                            onClick={() => drawing.setBrushColor(color)}
                                            className={`w-8 h-8 rounded-full border ${drawing.brushColor === color ? 'border-white' : 'border-transparent'}`}
                                            style={{ backgroundColor: color }}
                                        />
                                    ))}
                                </div>
                                <RangeSlider label="Tamaño" value={drawing.brushSize} min={1} max={50} onChange={drawing.setBrushSize} />
                                <button onClick={drawing.undo} className="w-full py-2 bg-zinc-800 rounded text-xs">Deshacer</button>
                                <button onClick={drawing.clearLines} className="w-full py-2 bg-red-900/50 text-red-200 rounded text-xs mt-2">Limpiar</button>
                            </div>
                        )}

                        {selectedTool === 'resize' && (
                            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                                <RangeSlider
                                    label="Escala Global"
                                    value={resize.scale}
                                    min={10}
                                    max={200}
                                    unit="%"
                                    onChange={resize.setScale}
                                />

                                <div className="space-y-3">
                                    <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Relación de Aspecto</h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        {Object.keys(resize.ASPECT_RATIOS).map((ratio) => (
                                            <button
                                                key={ratio}
                                                onClick={() => resize.changeAspectRatio(ratio)}
                                                className={`px-3 py-2 rounded-lg border text-xs font-medium transition-all ${resize.aspectRatio === ratio
                                                    ? 'bg-primary-500/20 border-primary-500 text-primary-400'
                                                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                                                    }`}
                                            >
                                                {ratio}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Dimensiones</label>
                                    <div className="flex items-center gap-3">
                                        <div className="relative flex-1">
                                            <input
                                                type="number"
                                                value={resize.dimensions.width}
                                                onChange={(e) => resize.setWidth(parseInt(e.target.value) || 512)}
                                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg py-1.5 pl-3 pr-8 text-xs text-zinc-200 focus:border-cyan-500 focus:outline-none"
                                            />
                                            <span className="absolute right-3 top-1.5 text-xs text-zinc-500">W</span>
                                        </div>
                                        <span className="text-zinc-600">×</span>
                                        <div className="relative flex-1">
                                            <input
                                                type="number"
                                                value={resize.dimensions.height}
                                                onChange={(e) => resize.setHeight(parseInt(e.target.value) || 512)}
                                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg py-1.5 pl-3 pr-8 text-xs text-zinc-200 focus:border-cyan-500 focus:outline-none"
                                            />
                                            <span className="absolute right-3 top-1.5 text-xs text-zinc-500">H</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {selectedTool === 'remove-bg' && (
                            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 rounded-lg p-3">
                                    <h4 className="text-cyan-400 font-medium text-xs mb-1">IA Auto Remove</h4>
                                    <p className="text-zinc-500 text-[10px] mb-3">Elimina el fondo automáticamente usando inteligencia artificial.</p>
                                    <button
                                        onClick={handleRemoveBackground}
                                        disabled={bgRemoval.isProcessing}
                                        className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white rounded-md text-xs font-medium shadow-lg shadow-cyan-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                    >
                                        {bgRemoval.isProcessing ? (
                                            <>
                                                <Loader2 className="w-3 h-3 animate-spin" />
                                                Procesando {bgRemoval.progress}%
                                            </>
                                        ) : bgRemoval.hasTransparentBg ? (
                                            <>
                                                <Check size={14} />
                                                Fondo Removido
                                            </>
                                        ) : (
                                            'Procesar Imagen'
                                        )}
                                    </button>
                                </div>

                                {bgRemoval.isProcessing && (
                                    <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
                                            style={{ width: `${bgRemoval.progress}%` }}
                                        />
                                    </div>
                                )}

                                {bgRemoval.hasTransparentBg && (
                                    <div className="space-y-3 pt-2 border-t border-white/5">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Color de Fondo</label>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setBackgroundColor('transparent')}
                                                className={`flex-1 py-1.5 rounded text-xs border ${backgroundColor === 'transparent' ? 'border-cyan-500 text-cyan-400 bg-cyan-500/10' : 'border-zinc-700 text-zinc-400'}`}
                                            >
                                                Transparente
                                            </button>
                                            <button
                                                onClick={() => setBackgroundColor('#ffffff')}
                                                className={`flex-1 py-1.5 rounded text-xs border ${backgroundColor !== 'transparent' ? 'border-cyan-500 text-cyan-400 bg-cyan-500/10' : 'border-zinc-700 text-zinc-400'}`}
                                            >
                                                Sólido
                                            </button>
                                        </div>

                                        {backgroundColor !== 'transparent' && (
                                            <div className="[&>div]:!bg-transparent [&>div]:!p-0 [&_input]:!px-1.5 [&_input]:!py-0.5 [&_input]:!text-xs [&_input]:!h-6 [&_input]:!min-h-0">
                                                <ColorPicker
                                                    value={backgroundColor}
                                                    onChange={setBackgroundColor}
                                                    width={280}
                                                    height={150}
                                                    hidePresets
                                                />
                                            </div>
                                        )}

                                        <button
                                            onClick={bgRemoval.cancelRemoval}
                                            className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-medium transition-all mt-2"
                                        >
                                            Restaurar Original
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="mt-auto pt-4 border-t border-white/5">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Upscale</span>
                                <div className="flex bg-zinc-950 rounded-md border border-white/10 p-0.5">
                                    {[1, 2, 4].map((factor) => (
                                        <button
                                            key={factor}
                                            onClick={() => setUpscaleFactor(factor)}
                                            className={`px-3 py-0.5 text-[10px] font-bold rounded-sm transition-all ${upscaleFactor === factor
                                                ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                                                : 'text-zinc-500 hover:text-zinc-300'
                                                }`}
                                        >
                                            {factor}x
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button
                                onClick={handleExport}
                                className="w-full py-2 bg-zinc-100 text-black font-bold rounded-lg hover:bg-white transition-colors"
                            >
                                Descargar
                            </button>
                        </div>
                    </aside>
                )}
            </div>
        </div>
    );
}