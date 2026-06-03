import React from 'react';

import { useLibraryQuery } from '../hooks/useLibraryQuery';
import { ToolPageLayout } from '../components/layout/ToolPageLayout';
import ImageGenerationForm from '../components/tools/image/ImageGenerationForm.jsx';
import GenerationGrid from '../components/generations/GenerationGrid.jsx';
import MobileToolHeader from '../components/layout/MobileToolHeader';
import { ToolPageHeader } from '../components/layout/ToolPageHeader';
import { useImageGenerationForm } from '../hooks/tools/useImageGenerationForm';
import { SelectionActionsBar } from '../components/SelectionActionsBar';

const ImageToolPage = () => {
  // ✅ Unified task sync with automatic Realtime → Polling fallback
  // ✅ Unified task sync is handled in MainLayout

  // Use the specialized form hook
  const formState = useImageGenerationForm();

  // ✅ Data Fetching filtrado por familias de imagen (últimas 20)
  const { tasks, isLoading: isLoadingTasks } = useLibraryQuery({
    filterModelFamily: ['imagen', 'gemini'],
    sortBy: 'created_at',
    order: 'desc',
    limit: 12,
  });

  return (
    <>
      <SelectionActionsBar />
      <ToolPageHeader
        mobileResultControls={
          <MobileToolHeader />
        }
      />
      <ToolPageLayout
        controls={<ImageGenerationForm {...formState} />}
        output={<GenerationGrid tasks={tasks} isLoading={isLoadingTasks} />}
      />
    </>
  );
};

export default ImageToolPage;