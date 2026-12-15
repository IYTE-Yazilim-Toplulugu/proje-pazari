import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useRouter } from 'next/navigation';
import ProjectDetailClient from '../ProjectDetailClient';
import { useSession } from '@/lib/hooks/authHooks';
import {
  useDeleteProject,
  useProjectApplications,
  useProjectDetail,
  useUpdateApplicationStatus,
  useUpdateProject,
  useUpdateProjectStatus,
} from '@/lib/hooks/projectHooks';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/lib/hooks/authHooks', () => ({
  useSession: jest.fn(),
}));

jest.mock('@/lib/hooks/projectHooks', () => ({
  useDeleteProject: jest.fn(),
  useProjectApplications: jest.fn(),
  useProjectDetail: jest.fn(),
  useUpdateApplicationStatus: jest.fn(),
  useUpdateProject: jest.fn(),
  useUpdateProjectStatus: jest.fn(),
}));

jest.mock('@/lib/hooks/useToast', () => ({
  useToast: () => ({ success: jest.fn() }),
}));

jest.mock('@/lib/hooks/useApiError', () => ({
  useApiError: () => ({ handleError: jest.fn() }),
}));

// The translation mock returns the key itself, so buttons are named by their
// message keys (e.g. "deleteProject.button").
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock('@/components/seo/StructuredData', () => function StructuredData() {
  return null;
});

jest.mock('@/components/projects/ApplicationsList', () => function ApplicationsList() {
  return null;
});

const mockPush = jest.fn();
const mockDelete = jest.fn();
const mockUpdate = jest.fn();

const project = {
  projectId: 'project-123',
  ownerId: 'owner-1',
  ownerName: 'Ada Lovelace',
  projectName: 'My Project',
  description: 'A project description long enough.',
  summary: 'Existing summary',
  maxTeamSize: 5,
  requiredSkills: ['React'],
  category: 'Web Development',
  status: 'OPEN',
  createdAt: '2026-09-22T12:00:00',
};

describe('ProjectDetailClient project management', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (useSession as jest.Mock).mockReturnValue({
      data: { userId: 'owner-1', isAuthenticated: true },
      isLoading: false,
    });
    (useProjectDetail as jest.Mock).mockReturnValue({ data: project, isLoading: false, error: null });
    (useProjectApplications as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
    (useUpdateApplicationStatus as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    });
    (useUpdateProjectStatus as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    });
    mockDelete.mockResolvedValue({ code: 0 });
    (useDeleteProject as jest.Mock).mockReturnValue({ mutateAsync: mockDelete, isPending: false });
    mockUpdate.mockResolvedValue({ code: 0, data: project });
    (useUpdateProject as jest.Mock).mockReturnValue({ mutateAsync: mockUpdate, isPending: false });
  });

  it('deletes the project only after confirmation and returns to /my-projects', async () => {
    render(<ProjectDetailClient projectId="project-123" />);

    fireEvent.click(screen.getByRole('button', { name: 'deleteProject.button' }));

    expect(screen.getByText('deleteProject.dialogTitle')).toBeInTheDocument();
    expect(mockDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'deleteProject.confirmButton' }));

    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('project-123'));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/my-projects'));
  });

  it('opens the shared form in edit mode and saves through useUpdateProject', async () => {
    render(<ProjectDetailClient projectId="project-123" />);

    fireEvent.click(screen.getByRole('button', { name: 'form.editTitle' }));

    const nameInput = screen.getByLabelText('projectName');
    expect(nameInput).toHaveValue('My Project');

    fireEvent.change(nameInput, { target: { value: 'Renamed Project' } });
    fireEvent.click(screen.getByRole('button', { name: 'form.editSubmit' }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith({
        projectId: 'project-123',
        payload: expect.objectContaining({
          projectName: 'Renamed Project',
          requiredSkills: ['React'],
        }),
      }),
    );
    await waitFor(() => expect(screen.queryByLabelText('projectName')).not.toBeInTheDocument());
  });
});
