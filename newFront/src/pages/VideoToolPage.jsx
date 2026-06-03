import React from 'react';

import { useLibraryQuery } from '../hooks/useLibraryQuery';
import { ToolPageLayout } from '../components/layout/ToolPageLayout';
import GenerationGrid from '../components/generations/GenerationGrid.jsx';
import MobileToolHeader from '../components/layout/MobileToolHeader';
import VideoParametersForm from '../components/tools/video/VideoParametersForm.jsx';
import { useVideoGenerationForm } from '../hooks/tools/useVideoGenerationForm';
import { ToolPageHeader } from '../components/layout/ToolPageHeader';
import { SelectionActionsBar } from '../components/SelectionActionsBar';

const VideoToolPage = () => {
  // ✅ Unified task sync with automatic Realtime → Polling fallback
  // ✅ Unified task sync is handled in MainLayout

  // Use the specialized form hook
  const formState = useVideoGenerationForm();

  // ✅ Data Fetching filtrado por familia veo (últimos 20)
  const { tasks, isLoading: isLoadingTasks } = useLibraryQuery({
    filterModelFamily: ['veo'],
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
        controls={<VideoParametersForm {...formState} />}
        output={<GenerationGrid tasks={tasks} isLoading={isLoadingTasks} />}
      />
    </>
  );
};

export default VideoToolPage;