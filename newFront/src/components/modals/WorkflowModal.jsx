import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
    X, ChevronLeft, Shirt, User, Sparkles,
    Upload, Wand2, Image as ImageIcon,
    LayoutTemplate, Scissors, ShoppingBag,
    Settings2, ChevronUp, ChevronDown, Zap, Loader2
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { VirtualTryOnPanel } from '../workflows/VirtualTryOnPanel';
import { HairSwapPanel } from '../workflows/HairSwapPanel';
import { AdsGeneratorPanel } from '../workflows/AdsGeneratorPanel';
import { useImageSelection } from '../../hooks/useImageSelection';
import { useModelsStore } from '../../store/useModelsStore';
import { useTaskCreation } from '../../hooks/useTaskCreation';
import { useProjectsStore } from '../../store/useProjectsStore';
import { usePreGenerationCheck } from '../../hooks/usePreGenerationCheck';
import { useMediaViewerStore } from '../../store/useMediaViewerStore';

// --- Components ---

const WorkflowButton = ({ icon: Icon, label, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`group relative flex items-center transition-all duration-300 overflow-hidden
      md:h-12 md:w-full md:rounded-xl md:mb-2 md:flex-row md:justify-start
      h-12 flex-1 md:flex-none flex-col justify-center rounded-none border-b-2
      ${isActive
                ? 'md:bg-gradient-to-r md:from-primary-500/20 md:to-transparent md:border-none border-primary-500 bg-primary-500/5'
                : 'text-text-secondary hover:text-neutral-200 hover:bg-neutral-800/50 border-transparent'
            }`}
        title={label}
    >
        {isActive && (
            <div className="hidden md:block absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary-400 shadow-[0_0_12px_rgba(var(--color-primary-400),0.8)] animate-in fade-in duration-300" />
        )}
        <div className="flex items-center justify-center md:w-[60px] md:flex-shrink-0 relative z-10">
            <Icon
                size={20}
                strokeWidth={1.5}
                className={`transition-all duration-300 md:w-6 md:h-6 ${isActive
                    ? 'text-primary-400 drop-shadow-[0_0_8px_rgba(var(--color-primary-400),0.4)] md:scale-110'
                    : 'md:group-hover:scale-110'
                    }`}
            />
        </div>
        <span className={`hidden md:block text-sm font-medium whitespace-nowrap opacity-0 -translate-x-4 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 transition-all duration-300 delay-75 ${isActive ? 'text-primary-100' : 'text-text-secondary'}`}>
            {label}
        </span>
    </button>
);

export default function WorkflowModal({ onClose, initialWorkflow = 'try-on' }) {
    const [activeWorkflow, setActiveWorkflow] = useState(initialWorkflow);
    const [mainImage, setMainImage] = useState(null);
    const [resultImage, setResultImage] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);

    // Centralized State
    const [workflowData, setWorkflowData] = useState({});
    const [settings, setSettings] = useState({ aspectRatio: '1:1', resolution: '1K' });
    const [showSettings, setShowSettings] = useState(false);
    const [currentTaskId, setCurrentTaskId] = useState(null);

    const { selectImage } = useImageSelection();
    const { openViewer } = useMediaViewerStore();

    // Integration Hooks
    const { models } = useModelsStore();
    const { createTask, isCreating } = useTaskCreation();
    const activeProjectId = useProjectsStore((state) => state.activeProjectId);
    const { canGenerate } = usePreGenerationCheck();

    // Gemini Model Logic
    const geminiModel = useMemo(() => {
        return models.find(m => m.family === 'gemini' && m.id.includes('pro')) ||
            models.find(m => m.family === 'gemini');
    }, [models]);

    const aspectRatios = geminiModel?.parameters?.aspectRatio?.values || ['1:1', '16:9', '9:16', '4:3', '3:4'];
    const resolutions = geminiModel?.parameters?.resolution?.values || ['1K'];
    const cost = geminiModel?.cost || 1;

    // Live Task Tracking
    const currentTask = useLiveQuery(
        () => currentTaskId ? db.tasks.get(currentTaskId) : null,
        [currentTaskId]
    );

    // Monitor task completion
    useEffect(() => {
        if (!currentTask) return;

        if (currentTask.status === 'completed' && currentTask.asset_url) {
            setResultImage(currentTask.asset_url);
            setIsProcessing(false);
        } else if (currentTask.status === 'failed') {
            setIsProcessing(false);
            setCurrentTaskId(null);
        }
    }, [currentTask]);

    const workflows = [
        { id: 'try-on', icon: Shirt, label: 'Probador Virtual', component: VirtualTryOnPanel },
        { id: 'hair-swap', icon: Scissors, label: 'Cambio de Pelo', component: HairSwapPanel },
        { id: 'ads', icon: ShoppingBag, label: 'Generador Ads', component: AdsGeneratorPanel },
    ];

    const ActiveComponent = workflows.find(w => w.id === activeWorkflow)?.component || VirtualTryOnPanel;

    const handleMainImageUpload = () => {
        selectImage((croppedUrl) => {
            setMainImage(croppedUrl);
        });
    };

    const handleDataChange = useCallback((data) => {
        setWorkflowData(prev => ({
            ...prev,
            [activeWorkflow]: { ...prev[activeWorkflow], ...data }
        }));
    }, [activeWorkflow]);

    const handleGenerate = async () => {
        if (!mainImage || !geminiModel) return;
        if (!canGenerate(cost)) return;

        const currentData = workflowData[activeWorkflow] || {};
        let prompt = currentData.prompt || '';
        let imageParts = [mainImage];

        // Construct payload based on workflow
        if (activeWorkflow === 'try-on') {
            prompt += `\n[Virtual Try-On]: Please perform virtual try-on with the provided garments.`;
            if (currentData.garments) {
                currentData.garments.forEach(g => imageParts.push(g.src));
            }
        } else if (activeWorkflow === 'hair-swap') {
            prompt += `\n[Hair Swap]: Please perform hair swap using the reference.`;
            if (currentData.hairRefImage) imageParts.push(currentData.hairRefImage);
            if (currentData.selectedColor) prompt += ` Target Color: ${currentData.selectedColor}`;
        }

        // Fallback prompt if empty (Gemini requires prompt)
        if (!prompt.trim()) {
            prompt = "Generate an image based on the provided inputs.";
        }

        const userParameters = {
            projectId: activeProjectId,
            aspectRatio: settings.aspectRatio,
            resolution: settings.resolution,
            imageParts: imageParts
        };

        try {
            setIsProcessing(true);
            const taskId = await createTask({
                modelId: geminiModel.id,
                prompt,
                userParameters
            });
            setCurrentTaskId(taskId);
        } catch (error) {
            console.error("Generation failed", error);
            setIsProcessing(false);
        }
    };

    const handleResultClick = () => {
        if (resultImage) {
            openViewer([{ asset_url: resultImage, type: 'image' }], 0);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background-primary/95 backdrop-blur-sm p-0 md:p-6 animate-in fade-in duration-200">
            <div className="relative w-full h-full max-w-[1600px] max-h-[900px] bg-background-primary flex flex-col overflow-hidden shadow-2xl shadow-black ring-1 ring-border rounded-none md:rounded-2xl">

                {/* Header */}
                <header className="h-12 md:h-16 bg-background-secondary/80 backdrop-blur-md border-b border-border/50 flex items-center justify-between px-4 md:px-6 z-40 relative flex-shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
                                <Wand2 className="text-white" size={18} />
                            </div>
                            <div>
                                <h2 className="text-text-primary font-bold tracking-tight text-sm">AI Studio Workflows</h2>
                                <p className="text-text-secondary text-[10px] font-medium hidden md:block">Generación Inteligente</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <button
                            onClick={onClose}
                            className="p-2 text-text-secondary hover:text-text-primary hover:bg-background-secondary rounded-lg transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </header>

                <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">

                    {/* Left Sidebar - Navigation */}
                    <aside className="group/sidebar md:w-[80px] md:hover:w-64 bg-background-primary/50 backdrop-blur-xl md:border-r border-b md:border-b-0 border-border/50 flex md:flex-col flex-row transition-[width] duration-300 z-30 md:pt-4 md:px-2 overflow-x-auto flex-shrink-0">
                        {workflows.map((wf) => (
                            <WorkflowButton
                                key={wf.id}
                                icon={wf.icon}
                                label={wf.label}
                                isActive={activeWorkflow === wf.id}
                                onClick={() => setActiveWorkflow(wf.id)}
                            />
                        ))}
                    </aside>

                    {/* Center Area - Workspace / Preview */}
                    <main className="flex-1 bg-background-primary relative overflow-hidden flex flex-col items-center justify-start md:justify-center p-2 md:p-6 overflow-y-auto">
                        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>

                        {/* Background Grid Pattern */}
                        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>

                        <div className="relative z-10 w-full max-w-5xl h-full flex flex-col md:flex-row gap-4 md:gap-6">

                            {/* Main Preview Area */}
                            <div className="flex-1 flex flex-col gap-3 h-full min-h-[250px]">
                                <div className="flex-1 bg-background-secondary/50 border border-border/50 rounded-xl overflow-hidden relative group">
                                    {!mainImage ? (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                                            onClick={handleMainImageUpload}>
                                            <div className="w-16 h-16 rounded-full bg-neutral-800/50 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300 border border-border group-hover:border-primary-500/30 group-hover:shadow-[0_0_30px_-5px_rgba(var(--color-primary-500),0.15)]">
                                                <Upload size={28} strokeWidth={1.5} />
                                            </div>
                                            <p className="text-sm font-medium">Sube tu imagen base</p>
                                            <p className="text-xs text-neutral-600 mt-1">Desde librería o dispositivo</p>
                                        </div>
                                    ) : (
                                        <div className="relative w-full h-full">
                                            <img src={mainImage} alt="Main" className="w-full h-full object-contain" />
                                            <button
                                                onClick={() => setMainImage(null)}
                                                className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-red-500/80 text-white rounded-lg backdrop-blur-md transition-colors"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Result Area (Conditional) */}
                                {resultImage && (
                                    <div
                                        onClick={handleResultClick}
                                        className="h-1/3 min-h-[120px] bg-background-secondary/50 border border-border/50 rounded-xl overflow-hidden relative animate-in slide-in-from-bottom-4 cursor-pointer hover:border-primary-500/50 transition-all group"
                                    >
                                        <div className="absolute top-2 left-3 px-2 py-1 bg-primary-500/20 border border-primary-500/30 rounded text-[10px] font-bold text-primary-400 uppercase tracking-wider z-10">
                                            Resultado
                                        </div>
                                        <img src={resultImage} alt="Result" className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" />
                                    </div>
                                )}
                            </div>

                        </div>
                    </main>

                    {/* Right Sidebar - Controls */}
                    <aside className="md:w-[360px] md:h-full md:border-l md:border-t-0 w-full h-auto border-t border-border/50 bg-background-secondary/80 backdrop-blur-xl flex flex-col z-30 flex-shrink-0">
                        <div className="p-4 border-b border-border/50">
                            <h3 className="text-base font-semibold text-text-primary flex items-center gap-2">
                                {workflows.find(w => w.id === activeWorkflow)?.icon && React.createElement(workflows.find(w => w.id === activeWorkflow).icon, { size: 18, className: "text-primary-400" })}
                                {workflows.find(w => w.id === activeWorkflow)?.label}
                            </h3>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 max-h-[350px] md:max-h-none">
                            <ActiveComponent
                                mainImage={mainImage}
                                setResultImage={setResultImage}
                                setIsProcessing={setIsProcessing}
                                isProcessing={isProcessing}
                                onDataChange={handleDataChange}
                            />
                        </div>

                        {/* Footer with Settings & Generate */}
                        <div className="p-4 border-t border-border/50 bg-background-primary/30 flex flex-col gap-3">

                            {/* Settings Toggle Row */}
                            <div className="flex justify-between items-center">
                                <button
                                    onClick={() => setShowSettings(!showSettings)}
                                    className="flex items-center gap-2 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
                                >
                                    <Settings2 size={14} />
                                    <span>Ajustes</span>
                                    {showSettings ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                </button>

                                <div className="flex items-center gap-1 text-xs font-semibold text-text-secondary">
                                    <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                                    <span className="text-neutral-300">{cost}</span>
                                </div>
                            </div>

                            {/* Collapsible Settings */}
                            {showSettings && (
                                <div className="grid grid-cols-2 gap-2 p-2 bg-background-secondary/50 rounded-lg border border-border/50 animate-in slide-in-from-top-2">
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-text-secondary font-medium uppercase">Formato</label>
                                        <select
                                            value={settings.aspectRatio}
                                            onChange={(e) => setSettings(prev => ({ ...prev, aspectRatio: e.target.value }))}
                                            className="w-full bg-background-primary border border-border rounded-md px-2 py-1 text-xs text-neutral-300 focus:outline-none focus:border-primary-500"
                                        >
                                            {aspectRatios.map(ar => <option key={ar} value={ar}>{ar}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-text-secondary font-medium uppercase">Resolución</label>
                                        <select
                                            value={settings.resolution}
                                            onChange={(e) => setSettings(prev => ({ ...prev, resolution: e.target.value }))}
                                            className="w-full bg-background-primary border border-border rounded-md px-2 py-1 text-xs text-neutral-300 focus:outline-none focus:border-primary-500"
                                        >
                                            {resolutions.map(res => <option key={res} value={res}>{res}</option>)}
                                        </select>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={handleGenerate}
                                disabled={!mainImage || isCreating}
                                className="w-full py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-500 hover:to-primary-600 text-white rounded-lg font-bold shadow-lg shadow-primary-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 group text-sm"
                            >
                                {isCreating ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Procesando...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={16} className="group-hover:animate-pulse" />
                                        <span>Generar</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </aside>

                </div>
            </div>
        </div>
    );
}
