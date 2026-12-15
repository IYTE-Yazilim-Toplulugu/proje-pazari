import { createProject, deleteProject, searchProjects, updateProject, updateProjectApplicationStatus } from '../project';
import { fetcher, mutator } from '../base';
import { MProjectListResponse, ProjectApplicationStatusEnum } from '@/lib/models';

jest.mock('../base', () => ({
  fetcher: jest.fn(),
  mutator: jest.fn(),
}));

describe('Project API functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('updateProjectApplicationStatus', () => {
    it('uses PUT for approving an application review', async () => {
      const response = { code: 0, message: 'Application reviewed successfully' };
      (mutator as jest.Mock).mockResolvedValue(response);

      const result = await updateProjectApplicationStatus(
        'application-123',
        ProjectApplicationStatusEnum.enum.APPROVED,
      );

      expect(mutator).toHaveBeenCalledWith(
        '/api/v1/applications/application-123/review',
        'put',
        expect.any(Object),
        { arg: { status: 'APPROVED', reviewMessage: '' } },
      );
      expect(result).toBe(response);
    });

    it('uses PUT for rejecting an application review', async () => {
      const response = { code: 0, message: 'Application reviewed successfully' };
      (mutator as jest.Mock).mockResolvedValue(response);

      const result = await updateProjectApplicationStatus(
        'application-456',
        ProjectApplicationStatusEnum.enum.REJECTED,
      );

      expect(mutator).toHaveBeenCalledWith(
        '/api/v1/applications/application-456/review',
        'put',
        expect.any(Object),
        { arg: { status: 'REJECTED', reviewMessage: '' } },
      );
      expect(result).toBe(response);
    });
  });

  describe('createProject', () => {
    it('POSTs the payload to /api/v1/projects without ownerId', async () => {
      const payload = {
        projectName: 'New Project',
        description: 'A project description long enough.',
        summary: 'Short summary',
        maxTeamSize: 5,
        requiredSkills: ['TypeScript'],
        category: 'Web Development',
      };
      const response = {
        code: 2,
        message: 'Project created successfully',
        data: { projectId: 'project-123', projectName: 'New Project' },
      };
      (mutator as jest.Mock).mockResolvedValue(response);

      const result = await createProject(payload);

      expect(mutator).toHaveBeenCalledWith(
        '/api/v1/projects',
        'post',
        expect.any(Object),
        { arg: payload },
      );
      expect((mutator as jest.Mock).mock.calls[0][3].arg).not.toHaveProperty('ownerId');
      expect(result).toBe(response);
    });
  });

  describe('updateProject', () => {
    it('PUTs the payload to the project detail endpoint', async () => {
      const payload = { projectName: 'Renamed Project' };
      const response = {
        code: 0,
        message: 'Project updated successfully',
        data: { projectId: 'project-123', projectName: 'Renamed Project' },
      };
      (mutator as jest.Mock).mockResolvedValue(response);

      const result = await updateProject('project-123', payload);

      expect(mutator).toHaveBeenCalledWith(
        '/api/v1/projects/project-123',
        'put',
        expect.any(Object),
        { arg: payload },
      );
      expect(result).toBe(response);
    });
  });

  describe('deleteProject', () => {
    it('DELETEs the project detail endpoint', async () => {
      const response = { code: 0, message: 'Project deleted successfully' };
      (mutator as jest.Mock).mockResolvedValue(response);

      const result = await deleteProject('project-123');

      expect(mutator).toHaveBeenCalledWith(
        '/api/v1/projects/project-123',
        'delete',
        expect.any(Object),
        { arg: null },
      );
      expect(result).toBe(response);
    });
  });

  describe('searchProjects', () => {
    it('returns the backend-provided project page without fabricating pagination', async () => {
      const response = {
        projects: [
          {
            projectId: 'project-123',
            ownerId: 'owner-123',
            ownerName: 'Ada Lovelace',
            projectName: 'Searchable Project',
            applicationCount: 4,
            status: 'OPEN',
          },
        ],
        currentPage: 2,
        totalPages: 5,
        totalElements: 49,
      };
      (fetcher as jest.Mock).mockResolvedValue(response);

      const result = await searchProjects('machine learning', { page: 2, size: 12 });

      expect(fetcher).toHaveBeenCalledWith(
        '/api/v1/search/projects?q=machine+learning&page=2&size=12',
        MProjectListResponse,
      );
      expect(result).toBe(response);
      expect(result.currentPage).toBe(2);
      expect(result.totalPages).toBe(5);
      expect(result.totalElements).toBe(49);
    });
  });
});
