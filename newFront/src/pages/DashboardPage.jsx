import React, { useState, useMemo, useEffect } from "react";
import { getPromptGuides } from "../data/dashboardData";
import { PromptGuideModal } from "./../components/dashboard/PromptGuideModal";
import { HeroSection } from "../components/dashboard/HeroSection";
import { PromptGuideCard } from "./../components/dashboard/PromptGuideCard";
import { ImageToolCards } from "../components/dashboard/ImageToolCards";
import { useLibraryQuery } from "../hooks/useLibraryQuery";
import { useUserStore } from "../store/useUserStore";
import { useProjectsStore } from "../store/useProjectsStore";
import { RecentProjectCard } from "../components/projects/RecentProjectCard";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { WorkflowGrid } from "../components/dashboard/WorkflowGrid";
import WorkflowModal from "../components/modals/WorkflowModal";



const DashboardPage = () => {
  const { t } = useTranslation('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState(null);

  // Workflow Modal State
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState('try-on');

  const handleOpenWorkflow = (workflowId) => {
    setSelectedWorkflow(workflowId);
    setShowWorkflowModal(true);
  };

  const { user } = useUserStore();
  const { projects } = useProjectsStore();

  // Query 1: Recent Creations (Optimized - fetch only 8 completed items)
  const { tasks: recentCreations, isLoading: isLoadingCreations } = useLibraryQuery({
    limit: 8,
    filterStatus: 'completed',
    sortBy: 'created_at',
    order: 'desc'
  });

  // Query 2: For Projects (Fetch last 50 to determine recent activity)
  const { tasks: recentGenerationsForProjects, isLoading: isLoadingGenerations } = useLibraryQuery({
    limit: 50,
    sortBy: 'created_at',
    order: 'desc'
  });

  const recentProjects = useMemo(() => {
    if (isLoadingGenerations || !projects || !recentGenerationsForProjects) return [];

    const projectsWithGenerations = projects
      .map((project) => {
        const generationsInProject = recentGenerationsForProjects.filter(
          (item) => item.projectId === project.id && item.status === 'completed',
        );
        if (generationsInProject.length === 0) return null;

        const lastUpdated = generationsInProject.reduce((latest, item) => {
          const itemDate = new Date(item.created_at);
          return itemDate > latest ? itemDate : latest;
        }, new Date(0));

        return {
          ...project,
          lastUpdated,
          imagePreviews: generationsInProject.slice(0, 3),
          generationCount: generationsInProject.length,
        };
      })
      .filter(Boolean);

    return projectsWithGenerations
      .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime())
      .slice(0, 3);
  }, [projects, recentGenerationsForProjects, isLoadingGenerations]);

  const promptGuides = getPromptGuides(t);

  const handleGuideClick = (guide) => {
    setSelectedGuide(guide);
    setIsModalOpen(true);
  };

  const hasContent = user && (recentProjects.length > 0 || recentCreations.length > 0);

  if (isLoadingGenerations || isLoadingCreations) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <>
      <PromptGuideModal
        guide={selectedGuide}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

      {showWorkflowModal && (
        <WorkflowModal
          onClose={() => setShowWorkflowModal(false)}
          initialWorkflow={selectedWorkflow}
        />
      )}

      <div className="w-full min-h-screen bg-background-primary p-6">
        <div className="w-full max-w-screen-2xl mx-auto space-y-12">
          <HeroSection />

          {/* AI Workflows Section */}
          <section className="mb-12">
            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">
                AI Workflows
              </h2>
              <p className="text-text-secondary">
                Herramientas de generación inteligente paso a paso
              </p>
            </div>
            <WorkflowGrid onOpenWorkflow={handleOpenWorkflow} />
          </section>

          {hasContent && recentProjects.length > 0 && (
            <section className="mb-12">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-text-primary">
                  {t('sections.recentProjects')}
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recentProjects.map((project) => (
                  <RecentProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {/* Image Tools Section */}
          <section className="mb-12">
            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">
                {t('sections.imageTools') || 'Herramientas de Imagen'}
              </h2>
              <p className="text-text-secondary">
                {t('sections.imageToolsSubtitle') || 'Edita tus imágenes con herramientas profesionales'}
              </p>
            </div>
            <ImageToolCards />
          </section>

          <section className="mb-12">
            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">
                {t('sections.promptGuides')}
              </h2>
              <p className="text-text-secondary">
                {t('sections.promptGuidesSubtitle')}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {promptGuides.map((guide, index) => (
                <PromptGuideCard
                  key={index}
                  guide={guide}
                  onClick={() => handleGuideClick(guide)}
                />
              ))}
            </div>
          </section>


        </div>
      </div>
    </>
  );
};

export default DashboardPage;
