import React from 'react';
import { FolderOpen, Layers, Clock, ArrowUpRight } from 'lucide-react';

export const RecentProjectCard = ({ project }) => {
  // Manejo robusto de fechas (acepta string o Date object)
  const formattedDate = project.lastUpdated instanceof Date 
    ? project.lastUpdated.toLocaleDateString() 
    : (project.lastUpdated || 'N/A');

  // Lógica para obtener la imagen principal basada en TU estructura
  const mainImage = project.imagePreviews && project.imagePreviews.length > 0 
    ? (project.imagePreviews[0].thumbnail_url || project.imagePreviews[0].asset_url)
    : null;

  return (
    <div className="group relative flex flex-col h-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-primary-900/10 dark:hover:shadow-black/40 hover:border-primary-500/30 transition-all duration-300 hover:-translate-y-1 cursor-pointer">
      
      {/* --- Image Area (Stack Effect) --- */}
      <div className="relative h-48 w-full bg-neutral-100 dark:bg-neutral-800/50 p-4 flex items-center justify-center overflow-hidden">
        
        {/* Capas decorativas detrás (efecto de pila de papeles) */}
        <div className="absolute bottom-3 w-[90%] h-full bg-white dark:bg-neutral-700/40 border border-neutral-200 dark:border-neutral-700 rounded-xl transform translate-y-2 scale-95 opacity-80 transition-transform group-hover:translate-y-3 shadow-sm" />
        <div className="absolute bottom-5 w-[85%] h-full bg-white dark:bg-neutral-600/30 border border-neutral-200 dark:border-neutral-700 rounded-xl transform translate-y-4 scale-90 opacity-60 transition-transform group-hover:translate-y-6 shadow-sm" />
        
        {/* Imagen Principal */}
        <div className="relative w-full h-full rounded-xl overflow-hidden shadow-md z-10 bg-white dark:bg-neutral-800 group-hover:shadow-lg transition-shadow">
          {mainImage ? (
            <>
              <img
                src={mainImage}
                alt={project.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              {/* Overlay oscuro sutil al hacer hover */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-neutral-400 gap-2 bg-neutral-50 dark:bg-neutral-800">
              <FolderOpen size={32} strokeWidth={1.5} />
            </div>
          )}
        </div>

        {/* Badge: Cantidad de generaciones */}
        {project.generationCount > 0 && (
          <div className="absolute top-6 right-6 z-20 bg-white/90 dark:bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold text-neutral-700 dark:text-neutral-300 shadow-sm flex items-center gap-1.5 border border-black/5 dark:border-white/10">
            <Layers size={12} className="text-primary-500" />
            {project.generationCount}
          </div>
        )}
      </div>

      {/* --- Content Info --- */}
      <div className="p-5 flex flex-col flex-grow bg-white dark:bg-transparent relative z-20">
        <div className="flex justify-between items-start mb-1">
          <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 truncate pr-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
            {project.name}
          </h3>
          <ArrowUpRight className="w-5 h-5 text-neutral-300 dark:text-neutral-600 group-hover:text-primary-500 transition-colors opacity-0 group-hover:opacity-100 transform translate-y-1 group-hover:translate-y-0 duration-300" />
        </div>
        
        <div className="mt-auto pt-4 flex items-center justify-between text-xs font-medium text-neutral-400 dark:text-neutral-500">
          <div className="flex items-center gap-1.5">
            <Clock size={13} />
            <span>{formattedDate}</span>
          </div>
          {/* Mostramos +X imágenes si hay más de 1 */}
          {project.generationCount > 1 && (
            <span>+{project.generationCount - 1} files inside</span>
          )}
        </div>
      </div>
    </div>
  );
};