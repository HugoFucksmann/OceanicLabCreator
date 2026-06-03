// src/tests/setup.ts

// Mock the shared libraries before all tests are run
jest.mock('@oceaniclab/shared', () => ({
    // Keep original exports for non-mocked parts
    ...jest.requireActual('@oceaniclab/shared'),

    // Mock the createTask function from cloudTasksClient
    createTask: jest.fn().mockResolvedValue({ name: 'projects/project-id/locations/location-id/queues/queue-id/tasks/task-id' }),

    // Mock the getSupabaseClient function to return a mocked Supabase client
    getSupabaseClient: jest.fn(() => ({
        from: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ 
            data: { id: 'mock-task-id' }, 
            error: null 
        }),
        auth: {
            getUser: jest.fn().mockResolvedValue({ 
                data: { user: { id: 'mock-user-id' } }, 
                error: null 
            })
        }
    })),
}));
