import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Check, FolderOpen } from 'lucide-react';
import { useProjectsStore } from '../../store/useProjectsStore';
import { useTranslation } from 'react-i18next';

export const ProjectSelector = () => {
  const { t } = useTranslation('layout');
  const { projects, activeProjectId, setActiveProjectId, addProject } = useProjectsStore();
  
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentProject = projects?.find((p) => p.id === activeProjectId);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleProjectSelect = (projectId) => {
    setActiveProjectId(projectId);
    setIsOpen(false);
  };

  const handleCreateProject = () => {
    // Ideally open a modal. For now, let's just prompt (simple fallback) or do nothing.
    // The user asked for UI parity, so the button should exist.
    // I will implement a simple prompt for now to make it functional.
    const name = prompt("Enter project name:");
    if (name) {
        addProject(name);
        setActiveProjectId(name);
    }
    setIsOpen(false);
  };

  return (
    <div className="flex items-center gap-2">
      <span className="hidden lg:inline text-xs text-neutral-400 font-medium tracking-wide uppercase">
        {t('projectSelector.currentProject')}
      </span>

      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-md border border-neutral-200 dark:border-neutral-700 transition-colors duration-200 min-w-[160px]"
        >
          <FolderOpen className="w-4 h-4 text-cyan-500" />
          <span className="text-sm flex-1 text-left truncate">
            {!activeProjectId || activeProjectId === 'all'
              ? t('projectSelector.allProjects')
              : currentProject?.name || activeProjectId}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-neutral-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 mt-1 w-full min-w-[200px] bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md shadow-xl overflow-hidden z-50 animate-fade-in-fast">
            <div className="py-1 max-h-60 overflow-y-auto">
              <button
                onClick={() => handleProjectSelect(null)}
                className="w-full flex items-center justify-between px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-neutral-400" />
                  {t('projectSelector.allProjects')}
                </span>
                {(!activeProjectId || activeProjectId === 'all') && (
                  <Check className="w-4 h-4 text-cyan-500" />
                )}
              </button>
              {projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleProjectSelect(project.id)}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors duration-150"
                >
                  <span className="flex items-center gap-2 truncate">
                    <FolderOpen className="w-4 h-4 text-neutral-400" />
                    {project.name}
                  </span>
                  {project.id === activeProjectId && (
                    <Check className="w-4 h-4 text-cyan-500" />
                  )}
                </button>
              ))}
            </div>

            <div className="border-t border-neutral-200 dark:border-neutral-700">
              <button
                onClick={handleCreateProject}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-cyan-600 dark:text-cyan-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors duration-150"
              >
                <Plus className="w-4 h-4" />
                {t('projectSelector.newProject')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
