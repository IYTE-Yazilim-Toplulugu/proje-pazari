import React, { type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import * as projectApi from '@/lib/api';
import { PROJECT_KEYS, useCreateProject, useDeleteProject, useUpdateProject } from '../projectHooks';

jest.mock('@/lib/api', () => ({
  getProjects: jest.fn(),
  getProject: jest.fn(),
  searchProjects: jest.fn(),
  applyToProject: jest.fn(),
  createProject: jest.fn(),
  updateProject: jest.fn(),
  deleteProject: jest.fn(),
  getProjectApplications: jest.fn(),
  withdrawApplication: jest.fn(),
  updateProjectApplicationStatus: jest.fn(),
  updateProjectStatus: jest.fn(),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const wrapper = ({ children }: { children: ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  return { queryClient, wrapper };
};

describe('project mutation hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('useCreateProject creates a project and invalidates the project lists', async () => {
    const { queryClient, wrapper } = createWrapper();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    const payload = { projectName: 'New Project', description: 'A project description long enough.' };
    (projectApi.createProject as jest.Mock).mockResolvedValueOnce({
      code: 2,
      data: { projectId: 'project-123', projectName: 'New Project' },
    });

    const { result } = renderHook(() => useCreateProject(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(payload);
    });

    expect(projectApi.createProject).toHaveBeenCalledWith(payload);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: PROJECT_KEYS.lists() });
  });

  it('useUpdateProject updates a project and invalidates its detail and the lists', async () => {
    const { queryClient, wrapper } = createWrapper();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    const payload = { projectName: 'Renamed Project' };
    (projectApi.updateProject as jest.Mock).mockResolvedValueOnce({
      code: 0,
      data: { projectId: 'project-123', projectName: 'Renamed Project' },
    });

    const { result } = renderHook(() => useUpdateProject(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ projectId: 'project-123', payload });
    });

    expect(projectApi.updateProject).toHaveBeenCalledWith('project-123', payload);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: PROJECT_KEYS.detail('project-123') });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: PROJECT_KEYS.lists() });
  });

  it('useDeleteProject deletes a project, drops its cached detail and invalidates the lists', async () => {
    const { queryClient, wrapper } = createWrapper();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    const removeSpy = jest.spyOn(queryClient, 'removeQueries');
    (projectApi.deleteProject as jest.Mock).mockResolvedValueOnce({ code: 0 });

    const { result } = renderHook(() => useDeleteProject(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('project-123');
    });

    expect(projectApi.deleteProject).toHaveBeenCalledWith('project-123');
    expect(removeSpy).toHaveBeenCalledWith({ queryKey: PROJECT_KEYS.detail('project-123') });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: PROJECT_KEYS.lists() });
  });

  it('does not invalidate queries when creation fails', async () => {
    const { queryClient, wrapper } = createWrapper();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    (projectApi.createProject as jest.Mock).mockRejectedValueOnce(new Error('Create failed'));

    const { result } = renderHook(() => useCreateProject(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        projectName: 'New Project',
        description: 'A project description long enough.',
      }).catch(() => undefined);
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});
