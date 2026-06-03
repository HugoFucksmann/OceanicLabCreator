import React from 'react';
import { Shirt, Scissors, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { useAuthGuard } from '../../hooks/useAuthGuard';

const WorkflowCard = ({ title, description, icon: Icon, color, onClick, gradient }) => (
  <div
    onClick={onClick}
    className="group relative overflow-hidden bg-white dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800/50 rounded-2xl p-5 cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-700/50 transition-all duration-500 hover:shadow-xl hover:shadow-neutral-300/50 dark:hover:shadow-black/50 hover:-translate-y-1 backdrop-blur-sm flex flex-col h-full"
  >
    {/* Background Gradient & Noise */}
    <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-20 dark:group-hover:opacity-10 transition-opacity duration-500`} />
    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 pointer-events-none mix-blend-overlay"></div>

    {/* Glow Effect (Scaled down) */}
    <div className={`absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br ${color} opacity-20 dark:opacity-10 blur-[60px] rounded-full group-hover:opacity-30 dark:group-hover:opacity-20 transition-all duration-700 group-hover:scale-125`} />

    <div className="relative z-10 flex flex-col h-full">
      {/* Header: Icon + Arrow */}
      <div className="flex justify-between items-start mb-3">
        <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-950/80 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center group-hover:scale-105 transition-transform duration-500 shadow-lg group-hover:border-neutral-300 dark:group-hover:border-white/10">
          <Icon className="text-neutral-700 dark:text-neutral-100 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors" size={20} strokeWidth={1.5} />
        </div>
        <div className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-white/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 -translate-x-2 group-hover:translate-x-0">
          <ArrowRight size={12} className="text-neutral-700 dark:text-white" />
        </div>
      </div>

      {/* Content */}
      <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 mb-2 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-neutral-900 group-hover:to-neutral-600 dark:group-hover:from-white dark:group-hover:to-neutral-400 transition-all duration-300">
        {title}
      </h3>

      <p className="text-xs text-neutral-500 dark:text-neutral-500 mb-4 flex-1 leading-relaxed group-hover:text-neutral-600 dark:group-hover:text-neutral-400 transition-colors line-clamp-3">
        {description}
      </p>

      {/* Footer Tag */}
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-600 group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors mt-auto">
        <Sparkles size={10} />
        <span>AI Workflow</span>
      </div>
    </div>
  </div>
);

export const WorkflowGrid = ({ onOpenWorkflow }) => {
  const { guardAction } = useAuthGuard();

  const workflows = [
    {
      id: 'try-on',
      title: 'Probador Virtual',
      description: 'Sube tu foto y prendas para generar un outfit completo adaptado a tu cuerpo.',
      icon: Shirt,
      color: 'from-pink-500 to-purple-600',
      gradient: 'from-pink-500/20 via-purple-500/20 to-transparent'
    },
    {
      id: 'hair-swap',
      title: 'Cambio de Look',
      description: 'Experimenta con nuevos cortes y estilos de peinado manteniendo tu identidad.',
      icon: Scissors,
      color: 'from-yellow-500 to-orange-600',
      gradient: 'from-yellow-500/20 via-orange-500/20 to-transparent'
    },
    {
      id: 'ads',
      title: 'Generador de Ads',
      description: 'Crea campañas publicitarias colocando productos en escenarios profesionales.',
      icon: ShoppingBag,
      color: 'from-cyan-500 to-blue-600',
      gradient: 'from-cyan-500/20 via-blue-500/20 to-transparent'
    }
  ];

  const handleWorkflowClick = (workflowId) => {
    guardAction(() => {
      onOpenWorkflow(workflowId);
    });
  };

  return (
    // Se ajustó el gap a gap-4 y se pueden poner hasta 4 columnas en pantallas muy grandes si quisieras
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 max-w-5xl mx-auto">
      {workflows.map((wf) => (
        <WorkflowCard
          key={wf.id}
          {...wf}
          onClick={() => handleWorkflowClick(wf.id)}
        />
      ))}
    </div>
  );
};