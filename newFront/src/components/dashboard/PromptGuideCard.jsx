import React from 'react';
import { ArrowRight, Clock, Sparkles, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const PromptGuideCard = ({ guide, onClick }) => {
  const { t } = useTranslation('dashboard');
  const IconComponent = guide.icon || BookOpen;

  const readTime = t('promptGuides.readTime');
  const category = t('promptGuides.category');

  return (
    <button
      onClick={onClick}
      className="group relative w-full flex flex-col h-full text-left bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-primary-500/10 hover:-translate-y-1 hover:border-primary-500/30"
    >
      {/* Decorative Gradient Background (Hover) */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/0 via-transparent to-primary-500/0 group-hover:from-primary-500/5 group-hover:to-purple-500/5 transition-all duration-500" />

      <div className="p-6 flex flex-col h-full relative z-10">
        {/* Header: Icon & Category */}
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 group-hover:bg-primary-500 group-hover:text-white transition-colors duration-300 shadow-sm">
            <IconComponent size={24} strokeWidth={1.5} />
          </div>
          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700">
            {category}
          </span>
        </div>

        {/* Content */}
        <div className="flex-grow">
          <h3 className="text-xl font-bold text-neutral-900 dark:text-white mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
            {guide.title}
          </h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed line-clamp-3">
            {guide.description}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-neutral-400 dark:text-neutral-500">
            <Clock size={14} />
            <span className="font-medium">{readTime}</span>
          </div>
          
          <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400 font-semibold text-xs uppercase tracking-wide opacity-0 group-hover:opacity-100 transform translate-x-[-10px] group-hover:translate-x-0 transition-all duration-300">
            {t('promptGuides.readGuide')} <ArrowRight size={14} />
          </div>
        </div>
      </div>
    </button>
  );
};