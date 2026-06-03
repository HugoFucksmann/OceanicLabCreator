import React, { useState } from 'react';
import { 
  X, 
  BookOpen, 
  Lightbulb, 
  CheckCircle2, 
  Copy, 
  Check, 
  Terminal, 
  Info 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

// --- Sub-componente: Caja de Prompt Copiable ---
const PromptBox = ({ text, label }) => {
  const { t } = useTranslation('dashboard');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-6 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111] shadow-sm">
      {/* Header de la caja */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-2">
            <Terminal size={14} className="text-primary-500" />
            <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
              {label || t('promptGuides.prompt')}
            </span>
        </div>
        <button 
          onClick={handleCopy}
          className="group flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-white dark:hover:bg-neutral-700 transition-all text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-primary-600 dark:hover:text-primary-400"
        >
          {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
          {copied ? <span className="text-green-600">{t('promptGuides.copied')}</span> : t('promptGuides.copy')}
        </button>
      </div>
      
      {/* Contenido del prompt */}
      <div className="p-4 font-mono text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap break-words selection:bg-primary-500/30">
        {text}
      </div>
    </div>
  );
};

// --- Componente Principal ---
export const PromptGuideModal = ({ guide, isOpen, onClose }) => {
  const { t } = useTranslation('dashboard');
  if (!isOpen || !guide) return null;

  const Icon = guide.icon || BookOpen;

  return (
    <div
      className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 md:p-6"
      onClick={onClose}
    >
      <div
        className="relative bg-white dark:bg-[#0a0a0a] w-full max-w-3xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-neutral-200 dark:border-neutral-800 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* --- 1. HEADER --- */}
        <div className="relative flex-shrink-0 bg-neutral-50/50 dark:bg-neutral-900/50 border-b border-neutral-200 dark:border-neutral-800 p-6 md:p-8">
            {/* Botón Cerrar */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors z-20"
            >
                <X size={24} />
            </button>

            <div className="flex gap-5 items-start relative z-10">
                {/* Icono Grande */}
                <div className="hidden md:flex flex-shrink-0 p-4 rounded-2xl bg-white dark:bg-neutral-800 shadow-sm border border-neutral-100 dark:border-neutral-700 items-center justify-center">
                    <Icon className="w-8 h-8 text-primary-500" />
                </div>

                {/* Títulos */}
                <div className="flex-1 pr-8">
                    <div className="flex items-center gap-3 mb-3">
                        {guide.category && (
                          <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 border border-primary-200 dark:border-primary-800/50">
                              {guide.category}
                          </span>
                        )}
                        {guide.readTime && (
                          <span className="flex items-center gap-1 text-xs font-medium text-neutral-500">
                             <Info size={12} /> {guide.readTime} read
                          </span>
                        )}
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white mb-2 leading-tight">
                        {guide.title}
                    </h2>
                    <p className="text-neutral-500 dark:text-neutral-400 text-base md:text-lg leading-snug">
                        {guide.description}
                    </p>
                </div>
            </div>
        </div>

        {/* --- 2. CONTENIDO SCROLLABLE --- */}
        <div className="flex-grow overflow-y-auto custom-scrollbar bg-white dark:bg-[#0a0a0a]">
          <div className="p-6 md:p-10 max-w-none">
            
            {guide.content.map((item, index) => {
              
              // TIPO: SUBTÍTULO
              if (item.type === 'subtitle') {
                return (
                  <div key={index} className="flex items-center gap-3 mt-10 mb-5 group">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400">
                       <Lightbulb size={18} />
                    </div>
                    <h3 className="text-xl font-bold text-neutral-800 dark:text-neutral-100 group-hover:text-primary-600 transition-colors">
                      {item.text}
                    </h3>
                  </div>
                );
              }

              // TIPO: PÁRRAFO
              if (item.type === 'paragraph') {
                return (
                  <p key={index} className="text-base text-neutral-600 dark:text-neutral-300 leading-8 mb-6 font-normal">
                    {item.text}
                  </p>
                );
              }

              // TIPO: LISTA
              if (item.type === 'list') {
                return (
                    <ul key={index} className="space-y-4 mb-8 bg-neutral-50 dark:bg-neutral-900/40 p-6 rounded-2xl border border-neutral-100 dark:border-neutral-800/60">
                        {item.items.map((listItem, i) => (
                            <li key={i} className="flex gap-3 text-neutral-700 dark:text-neutral-300 text-sm md:text-base leading-relaxed">
                                <CheckCircle2 className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
                                {/* Renderizamos HTML para permitir <strong> dentro de los items */}
                                <span dangerouslySetInnerHTML={{ __html: listItem }} />
                            </li>
                        ))}
                    </ul>
                );
              }

              // TIPO: PROMPT BOX
              if (item.type === 'prompt-box') {
                return <PromptBox key={index} text={item.text} label={item.label} />;
              }

              // TIPO: TIP (Consejo destacado)
              if (item.type === 'tip') {
                return (
                    <div key={index} className="flex gap-4 p-5 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/10 dark:to-orange-900/10 border border-amber-200 dark:border-amber-800/30 text-amber-900 dark:text-amber-100 mb-8 shadow-sm">
                        <Lightbulb className="w-6 h-6 flex-shrink-0 text-amber-500" fill="currentColor" fillOpacity={0.2} />
                        <div>
                          <p className="font-bold text-amber-700 dark:text-amber-400 text-sm uppercase mb-1 tracking-wide">{t('promptGuides.proTip')}</p>
                          <p className="text-sm md:text-base font-medium leading-relaxed">
                              {item.text}
                          </p>
                        </div>
                    </div>
                );
              }

              return null;
            })}

            {/* --- 3. FOOTER DEL CONTENIDO --- */}
            <div className="mt-12 pt-8 border-t border-neutral-100 dark:border-neutral-800 text-center">
                <p className="text-neutral-500 dark:text-neutral-400 mb-4 text-sm">
                  {t('promptGuides.readyToApply')}
                </p>
                <button 
                    onClick={onClose}
                    className="px-8 py-3 bg-neutral-900 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 rounded-xl font-bold transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg"
                >
                    {t('promptGuides.startCreating')}
                </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};