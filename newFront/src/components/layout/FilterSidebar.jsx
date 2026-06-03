import React from 'react';
import { X, Filter, Calendar, Folder, Image, Video, CheckCircle, AlertCircle, Clock, Trash2 } from 'lucide-react';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useProjectsStore } from '../../store/useProjectsStore';
import { useTranslation } from 'react-i18next';

export const FilterSidebar = ({ isOpen, onClose }) => {
  const { t } = useTranslation('library');
  const {
    filterStatus,
    setFilterStatus,
    filterProjectId,
    setFilterProjectId,
    filterMediaType,
    setFilterMediaType,
    clearFilters
  } = useLibraryStore();

  const { projects } = useProjectsStore();

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity animate-in fade-in-0 duration-300"
        onClick={onClose}
      />
      
      {/* Sidebar Panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-80 bg-neutral-900 shadow-2xl border-l border-neutral-800 flex flex-col animate-in slide-in-from-right-12 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-neutral-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-primary-400" />
            <h2 className="text-lg font-semibold text-white">{t('filters.title')}</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-neutral-800 text-neutral-500 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          
          {/* Date Range Filter */}
          <FilterSection title={t('filters.dateRange.title')} icon={<Calendar size={14} />}>
            <div className="grid grid-cols-2 gap-2">
              <FilterButton label={t('filters.dateRange.last7Days')} />
              <FilterButton label={t('filters.dateRange.last30Days')} />
              <FilterButton label={t('filters.dateRange.thisMonth')} />
              <FilterButton label={t('filters.dateRange.thisYear')} />
            </div>
          </FilterSection>

          {/* Project Filter */}
          <FilterSection title={t('filters.project.title')} icon={<Folder size={14} />}>
             <div className="flex flex-wrap gap-2">
                <FilterButton 
                    active={filterProjectId === ''}
                    onClick={() => setFilterProjectId('')}
                    label={t('filters.project.all')}
                />
                {projects.map(p => (
                    <FilterButton 
                        key={p.id}
                        active={filterProjectId === p.id}
                        onClick={() => setFilterProjectId(p.id)}
                        label={p.name}
                    />
                ))}
            </div>
          </FilterSection>

          {/* Status Filter */}
          <FilterSection title={t('filters.status.title')} icon={<CheckCircle size={14} />}>
            <div className="flex flex-wrap gap-2">
              <FilterButton active={filterStatus === ''} onClick={() => setFilterStatus('')} label={t('filters.status.all')}/>
              <FilterButton active={filterStatus === 'completed'} onClick={() => setFilterStatus('completed')} label={t('filters.status.completed')}/>
              <FilterButton active={filterStatus === 'processing'} onClick={() => setFilterStatus('processing')} label={t('filters.status.processing')}/>
              <FilterButton active={filterStatus === 'failed'} onClick={() => setFilterStatus('failed')} label={t('filters.status.failed')}/>
            </div>
          </FilterSection>

          {/* Media Type Filter */}
          <FilterSection title={t('filters.mediaType.title')} icon={<Image size={14} />}>
            <div className="flex flex-wrap gap-2">
               <FilterButton active={filterMediaType === ''} onClick={() => setFilterMediaType('')} label={t('filters.mediaType.all')} />
              <FilterButton active={filterMediaType === 'image'} onClick={() => setFilterMediaType('image')} label={t('filters.mediaType.images')} />
              <FilterButton active={filterMediaType === 'video'} onClick={() => setFilterMediaType('video')} label={t('filters.mediaType.videos')} />
            </div>
          </FilterSection>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-800">
          <button
            onClick={clearFilters}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-neutral-700 text-neutral-300 hover:bg-neutral-800 hover:border-neutral-600 hover:text-white transition-colors text-sm font-medium"
          >
            <Trash2 size={14} />
            {t('filters.clearAll')}
          </button>
        </div>
      </div>
    </>
  );
};

// Section wrapper for consistent styling
const FilterSection = ({ title, icon, children }) => (
  <div className="space-y-3 py-4 border-b border-neutral-800 last:border-b-0">
    <h3 className="text-sm font-medium text-neutral-400 uppercase tracking-wider flex items-center gap-2">
      {icon} {title}
    </h3>
    {children}
  </div>
);

// Unified, redesigned filter button
const FilterButton = ({ active, onClick, label, className = '' }) => (
  <button
    onClick={onClick}
    className={`flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all border ${
      active 
        ? 'bg-primary-600 border-primary-600 text-white shadow-md shadow-primary-900/20' 
        : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:bg-neutral-700 hover:border-neutral-600'
    } ${className}`}
  >
    {label}
  </button>
);
