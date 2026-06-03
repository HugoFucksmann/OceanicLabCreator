import React, { useState, useEffect } from 'react';
import { useModelsStore } from '../store/useModelsStore';
import { useTaskCreation } from '../hooks/useTaskCreation';
import { useUserStore } from '../store/useUserStore';
import { MainLayout } from '../components/layout/MainLayout';
import { Spinner } from '../components/Spinner';
import { toast } from 'react-hot-toast';

import GenerationGrid from '../components/generations/GenerationGrid';
import { useLibraryQuery } from '../hooks/useLibraryQuery';

const GenerationPage = () => {
  const { models, isLoading: isLoadingModels, error: modelsError } = useModelsStore();
  const { createTask } = useTaskCreation();
  const { user, isAuthenticated } = useUserStore();

  // Fetch recent tasks for this view (limit to 4 for a "recent" view)
  const { tasks: recentTasks, isLoading: isLoadingTasks } = useLibraryQuery({ 
    limit: 4,
    sortBy: 'created_at',
    order: 'desc'
  });

  const [selectedModelId, setSelectedModelId] = useState('');
  const [prompt, setPrompt] = useState('');
  const [currentParameters, setCurrentParameters] = useState({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [file, setFile] = useState(null); // Para manejar la carga de archivos (ej. para Gemini)

  const selectedModel = models.find(m => m.id === selectedModelId);

  useEffect(() => {
    if (!isLoadingModels && models.length > 0 && !selectedModelId) {
      // Seleccionar el primer modelo por defecto si no hay ninguno seleccionado
      setSelectedModelId(models[0].id);
    }
  }, [models, isLoadingModels, selectedModelId]);

  useEffect(() => {
    // Resetear parámetros cuando cambia el modelo seleccionado
    if (selectedModel) {
      const defaultParams = {};
      for (const key in selectedModel.parameters) {
        if (selectedModel.parameters[key].default !== undefined) {
          defaultParams[key] = selectedModel.parameters[key].default;
        }
      }
      setCurrentParameters(defaultParams);
    }
  }, [selectedModel]);

  const handleParameterChange = (paramName, value) => {
    setCurrentParameters(prev => ({ ...prev, [paramName]: value }));
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Debes iniciar sesión para generar contenido.');
      return;
    }
    if (!selectedModelId || !prompt) {
      toast.error('Por favor, selecciona un modelo y escribe un prompt.');
      return;
    }

    setIsGenerating(true);
    try {
      await createTask({
        modelId: selectedModelId,
        prompt,
        userParameters: { ...currentParameters, projectId: 'default' }, // Añadir projectId si es necesario
        file: selectedModel.family === 'gemini' ? file : null, // Pasar el archivo solo para Gemini
      });
      toast.success('Tarea de generación enviada!');
      setPrompt(''); // Limpiar prompt después de enviar
      setFile(null); // Limpiar archivo
    } catch (error) {
      console.error('Error al enviar la tarea:', error);
      toast.error(error.message || 'Error al generar contenido.');
    } finally {
      setIsGenerating(false);
    }
  };

  if (isLoadingModels) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center h-full">
          <Spinner />
          <p className="ml-2 text-gray-600">Cargando modelos...</p>
        </div>
      </MainLayout>
    );
  }

  if (modelsError) {
    return (
      <MainLayout>
        <div className="text-red-500 text-center p-4">
          Error al cargar modelos: {modelsError}
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto p-4 flex flex-col lg:flex-row gap-6 h-full">
        {/* Form Section */}
        <div className="w-full lg:w-1/4 flex flex-col">
          <h1 className="text-2xl font-bold mb-4">Generación de Contenido</h1>

          <form onSubmit={handleSubmit} className="bg-white dark:bg-neutral-800 p-6 rounded-lg shadow-md flex-shrink-0">
            {/* Selector de Modelo */}
            <div className="mb-4">
              <label htmlFor="model-select" className="block text-neutral-700 dark:text-neutral-200 text-sm font-bold mb-2">
                Modelo de IA:
              </label>
              <select
                id="model-select"
                className="shadow border rounded w-full py-2 px-3 text-neutral-700 dark:text-neutral-200 dark:bg-neutral-700 leading-tight focus:outline-none focus:shadow-outline"
                value={selectedModelId}
                onChange={(e) => setSelectedModelId(e.target.value)}
              >
                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.display_name} ({model.cost} créditos)
                  </option>
                ))}
              </select>
            </div>

            {/* Campo de Prompt */}
            <div className="mb-4">
              <label htmlFor="prompt-input" className="block text-neutral-700 dark:text-neutral-200 text-sm font-bold mb-2">
                Prompt:
              </label>
              <textarea
                id="prompt-input"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-neutral-700 dark:text-neutral-200 dark:bg-neutral-700 leading-tight focus:outline-none focus:shadow-outline h-32 resize-none"
                placeholder="Describe lo que quieres generar..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                required
              ></textarea>
            </div>

            {/* Controles de Parámetros Dinámicos */}
            <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
              {selectedModel && selectedModel.parameters && Object.keys(selectedModel.parameters).map(paramKey => {
                const param = selectedModel.parameters[paramKey];
                if (param.values) {
                  // Selector para valores predefinidos
                  return (
                    <div key={paramKey}>
                      <label htmlFor={paramKey} className="block text-neutral-700 dark:text-neutral-200 text-sm font-bold mb-1">
                        {paramKey.charAt(0).toUpperCase() + paramKey.slice(1).replace(/([A-Z])/g, ' $1').trim()}:
                      </label>
                      <select
                        id={paramKey}
                        className="shadow border rounded w-full py-2 px-3 text-neutral-700 dark:text-neutral-200 dark:bg-neutral-700 leading-tight focus:outline-none focus:shadow-outline"
                        value={currentParameters[paramKey] || ''}
                        onChange={(e) => handleParameterChange(paramKey, e.target.value)}
                      >
                        {param.values.map(value => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                } else if (paramKey === 'maxInputImages' && selectedModel.family === 'gemini') {
                  // Input de archivo para Gemini si soporta imágenes de entrada
                  return (
                    <div key={paramKey}>
                      <label htmlFor="image-upload" className="block text-neutral-700 dark:text-neutral-200 text-sm font-bold mb-1">
                        Subir Imagen (opcional, máx. {param.default || 1}):
                      </label>
                      <input
                        type="file"
                        id="image-upload"
                        className="shadow border rounded w-full py-2 px-3 text-neutral-700 dark:text-neutral-200 dark:bg-neutral-700 leading-tight focus:outline-none focus:shadow-outline"
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                    </div>
                  );
                }
                return null;
              })}
            </div>

            {/* Botón de Generar */}
            <div className="flex items-center justify-between mt-6">
              <button
                type="submit"
                className="bg-primary-600 hover:bg-primary-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full flex justify-center items-center"
                disabled={isGenerating}
              >
                {isGenerating ? <Spinner className="w-5 h-5 mr-2" /> : 'Generar'}
              </button>
            </div>
            {user && <p className="text-neutral-500 text-xs text-center mt-2">Créditos disponibles: {user.credits}</p>}
          </form>
        </div>

        {/* Results Section */}
        <div className="w-full lg:w-3/4 flex flex-col min-h-0">
          <h2 className="text-xl font-bold mb-4">Resultados Recientes</h2>
          <div className="flex-1 min-h-0 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800">
             <GenerationGrid tasks={recentTasks} isLoading={isLoadingTasks} />
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default GenerationPage;
