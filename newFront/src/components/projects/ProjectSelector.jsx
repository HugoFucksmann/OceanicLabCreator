import React, { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { useProjectsStore } from '../../store/useProjectsStore';
import { ParameterControl } from '../ui/ParameterControl';
import { FolderPlus } from 'lucide-react';

export const ProjectSelector = () => {
  // Get all tasks from the local DB to derive projects from them
  const allTasks = useLiveQuery(() => db.tasks.toArray(), []);

  const { 
    projects, 
    activeProjectId, 
    setActiveProjectId, 
    deriveProjectsFromTasks,
    addProject
  } = useProjectsStore();

  const isLoading = allTasks === undefined;

  // Effect to derive projects when tasks change
  useEffect(() => {
    if (allTasks) {
      deriveProjectsFromTasks(allTasks);
    }
  }, [allTasks, deriveProjectsFromTasks]);

  // Effect to ensure an active project is always set
  useEffect(() => {
    if (projects.length > 0) {
      if (!activeProjectId || !projects.some(p => p.id === activeProjectId)) {
        setActiveProjectId(projects[0].id);
      }
    }
  }, [projects, activeProjectId, setActiveProjectId]);

  const handleCreateProject = () => {
    const newProjectName = prompt('Enter new project name:');
    if (newProjectName) {
      addProject(newProjectName);
      setActiveProjectId(newProjectName);
    }
  };

  const options = [
    ...projects.map(p => ({ label: p.name, value: p.id })),
    { label: 'Create New Project...', value: 'CREATE_NEW' }
  ];

  const handleChange = (value) => {
    if (value === 'CREATE_NEW') {
      handleCreateProject();
    } else {
      setActiveProjectId(value);
    }
  };

  if (isLoading) {
    return <div>Loading projects...</div>;
  }

  return (
    <div className="w-64">
      <ParameterControl
        value={activeProjectId}
        onChange={handleChange}
        options={options}
        aria-label="Select Project"
        icon={FolderPlus}
      />
    </div>
  );
};
