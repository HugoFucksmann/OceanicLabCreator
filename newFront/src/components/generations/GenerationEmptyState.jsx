import React from 'react';
import { Sparkles, Lightbulb, ArrowRight, Film, Wand2 } from 'lucide-react';

export const GenerationEmptyState = () => {
  
  // Ejemplos de prompts para inspirar al usuario
  const suggestionCards = [
    {
      icon: <Film className="w-5 h-5 text-blue-500" />,
      title: "Cinematic Drone Shot",
      prompt: "A breathtaking drone shot flying over a futuristic cyberpunk city at night, neon lights reflecting on wet pavement, 4k, cinematic lighting.",
      color: "bg-blue-50 hover:border-blue-200"
    },
    {
      icon: <Wand2 className="w-5 h-5 text-purple-500" />,
      title: "Abstract Animation",
      prompt: "Fluid liquid metal shifting shapes in zero gravity, chromatic aberration, iridescent colors, smooth motion, 60fps.",
      color: "bg-purple-50 hover:border-purple-200"
    },
    {
      icon: <Sparkles className="w-5 h-5 text-amber-500" />,
      title: "Nature Timelapse",
      prompt: "Timelapse of a blooming orchid flower in a rainforest, macro lens, soft sunlight filtering through leaves, highly detailed.",
      color: "bg-amber-50 hover:border-amber-200"
    }
  ];

  return (
    <div className="h-full w-full overflow-y-auto p-6">
      <div className="flex flex-col items-center justify-center min-h-full max-w-4xl mx-auto space-y-12">
        
        {/* SECCIÓN 1: Hero / Bienvenida */}
        <div className="text-center space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 mb-4">
            <Film className="w-8 h-8 text-white" strokeWidth={1.5} />
          </div>
          <h2 className="text-2xl font-bold text-neutral-800">
            Ready to Create Magic?
          </h2>
          <p className="text-neutral-500 max-w-md mx-auto">
            Your canvas is empty. Start by describing your vision above, or pick a starter idea below to test the AI capabilities.
          </p>
        </div>

        {/* SECCIÓN 2: Prompt Starters (Inspiración) */}
        <div className="w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100">
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider">
              Try a sample prompt
            </h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {suggestionCards.map((card, idx) => (
              <button
                key={idx}
                className={`group relative flex flex-col text-left p-5 rounded-xl border border-neutral-200 transition-all duration-300 hover:shadow-md hover:-translate-y-1 ${card.color} bg-white`}
                onClick={() => console.log("Prompt clicked:", card.prompt)} // Aquí podrías conectar una función para llenar el input
              >
                <div className="mb-3 bg-white w-fit p-2 rounded-lg shadow-sm border border-neutral-100 group-hover:scale-110 transition-transform">
                  {card.icon}
                </div>
                <h4 className="font-semibold text-neutral-800 mb-1">
                  {card.title}
                </h4>
                <p className="text-xs text-neutral-500 line-clamp-2 mb-4 leading-relaxed">
                  "{card.prompt}"
                </p>
                
                <div className="mt-auto flex items-center text-xs font-medium text-neutral-400 group-hover:text-neutral-800 transition-colors">
                  Use this prompt <ArrowRight className="w-3 h-3 ml-1 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* SECCIÓN 3: Pro Tip (Educación) */}
        <div className="w-full max-w-2xl animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
          <div className="bg-gradient-to-r from-neutral-50 to-white border border-neutral-200 rounded-xl p-5 flex items-start gap-4">
            <div className="bg-yellow-100 p-2 rounded-lg shrink-0">
              <Lightbulb className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-neutral-800 mb-1">
                Pro Tip: Be specific about lighting
              </h4>
              <p className="text-sm text-neutral-600 leading-relaxed">
                To get more professional results, try adding keywords like 
                <span className="inline-block mx-1 px-1.5 py-0.5 bg-neutral-100 rounded border border-neutral-200 text-xs font-mono text-neutral-700">cinematic lighting</span>, 
                <span className="inline-block mx-1 px-1.5 py-0.5 bg-neutral-100 rounded border border-neutral-200 text-xs font-mono text-neutral-700">golden hour</span>, or 
                <span className="inline-block mx-1 px-1.5 py-0.5 bg-neutral-100 rounded border border-neutral-200 text-xs font-mono text-neutral-700">volumetric fog</span> 
                to your description.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};