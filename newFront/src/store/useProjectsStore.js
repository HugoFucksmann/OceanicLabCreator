import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useProjectsStore = create(
  persist(
    (set, get) => ({
      projects: [], // Array of { id: string, name: string }
      activeProjectId: null,

      setActiveProjectId: (projectId) => set({ activeProjectId: projectId }),

      /**
       * Derives the project list from an array of tasks and merges it with existing projects.
       * @param {Array<object>} tasks - An array of task objects, each with a `projectId`.
       */
      deriveProjectsFromTasks: (tasks) => {
        const existingProjects = get().projects;
        const projectIdsFromTasks = new Set(tasks.map(t => t.projectId).filter(Boolean));

        // Add existing local projects to the set to ensure they are not lost
        existingProjects.forEach(p => projectIdsFromTasks.add(p.id));

        const newProjects = Array.from(projectIdsFromTasks).map(id => ({ id, name: id }));

        // ✅ OPTIMIZACIÓN: Solo actualizar si realmente cambió
        const hasChanged =
          newProjects.length !== existingProjects.length ||
          newProjects.some(np => !existingProjects.find(ep => ep.id === np.id));

        if (hasChanged) {
          set({ projects: newProjects });
        }
      },

      /**
       * Adds a new project locally if it doesn't already exist.
       * @param {string} projectName - The name of the new project.
       */
      addProject: (projectName) => {
        const existingProjects = get().projects;
        if (projectName && !existingProjects.some(p => p.id === projectName)) {
          const newProject = { id: projectName, name: projectName };
          set({ projects: [...existingProjects, newProject] });
        }
      },

      /**
       * Removes a project by ID.
       * @param {string} projectId - The project ID to remove.
       */
      removeProject: (projectId) => {
        const existingProjects = get().projects;
        set({ projects: existingProjects.filter(p => p.id !== projectId) });

        // If removing active project, clear it
        if (get().activeProjectId === projectId) {
          set({ activeProjectId: null });
        }
      },
    }),
    {
      name: 'oceanic-projects-storage', // name of the item in the storage (must be unique)
      storage: localStorage, // (optional) by default, 'localStorage' is used
      partialize: (state) => ({ activeProjectId: state.activeProjectId }), // Only persist the active project ID
    }
  )
);

// ===== OPTIMIZED SELECTORS =====
// These selectors help prevent unnecessary re-renders by allowing components
// to subscribe only to the specific data they need.

/**
 * Selector to get all projects.
 * @param {object} state - Zustand state
 * @returns {Array} Projects array
 */
export const selectProjects = (state) => state.projects;

/**
 * Selector to get active project ID.
 * @param {object} state - Zustand state
 * @returns {string|null} Active project ID
 */
export const selectActiveProjectId = (state) => state.activeProjectId;

/**
 * Selector to get active project object.
 * @param {object} state - Zustand state
 * @returns {object|null} Active project
 */
export const selectActiveProject = (state) => {
  if (!state.activeProjectId) return null;
  return state.projects.find(p => p.id === state.activeProjectId) || null;
};

/**
 * Selector to get a specific project by ID.
 * @param {string} projectId - The project ID to find
 * @returns {function} Selector function
 */
export const selectProjectById = (projectId) => (state) => {
  return state.projects.find(p => p.id === projectId) || null;
};

/**
 * Selector to get projects count.
 * @param {object} state - Zustand state
 * @returns {number} Number of projects
 */
export const selectProjectsCount = (state) => state.projects.length;
