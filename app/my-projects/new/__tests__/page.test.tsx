import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useRouter } from 'next/navigation';
import NewProjectPage from '../page';
import { useSession } from '@/lib/hooks/authHooks';
import { useCreateProject } from '@/lib/hooks/projectHooks';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/lib/hooks/authHooks', () => ({
  useSession: jest.fn(),
}));

jest.mock('@/lib/hooks/projectHooks', () => ({
  useCreateProject: jest.fn(),
}));

jest.mock('@/lib/hooks/useToast', () => ({
  useToast: () => ({ success: jest.fn() }),
}));

jest.mock('@/lib/hooks/useApiError', () => ({
  useApiError: () => ({ handleError: jest.fn() }),
}));

// The translation mock returns the key itself, so labels are key names such as
// "projectName" and the submit button is named "form.createSubmit".
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

const mockPush = jest.fn();

describe('NewProjectPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
  });

  it('redirects guests to /login', async () => {
    (useSession as jest.Mock).mockReturnValue({
      data: { isAuthenticated: false },
      isLoading: false,
    });
    (useCreateProject as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    });

    render(<NewProjectPage />);

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/login'));
  });

  it('creates the project and navigates to its detail page', async () => {
    (useSession as jest.Mock).mockReturnValue({
      data: { isAuthenticated: true, userId: 'owner-1' },
      isLoading: false,
    });
    const mutateAsync = jest.fn().mockResolvedValue({
      code: 2,
      data: { projectId: 'project-123', projectName: 'New Project' },
    });
    (useCreateProject as jest.Mock).mockReturnValue({ mutateAsync, isPending: false });

    render(<NewProjectPage />);

    fireEvent.change(screen.getByLabelText('projectName'), {
      target: { value: 'New Project' },
    });
    fireEvent.change(screen.getByLabelText('description'), {
      target: { value: 'A project description long enough.' },
    });
    fireEvent.change(screen.getByLabelText('requiredSkills'), {
      target: { value: 'React, TypeScript' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'form.createSubmit' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/my-projects/project-123'));
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        projectName: 'New Project',
        requiredSkills: ['React', 'TypeScript'],
      }),
    );
    expect(mutateAsync.mock.calls[0][0]).not.toHaveProperty('ownerId');
  });

  it('returns to /my-projects when the form is cancelled', () => {
    (useSession as jest.Mock).mockReturnValue({
      data: { isAuthenticated: true, userId: 'owner-1' },
      isLoading: false,
    });
    (useCreateProject as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
    });

    render(<NewProjectPage />);

    fireEvent.click(screen.getByRole('button', { name: 'cancel' }));

    expect(mockPush).toHaveBeenCalledWith('/my-projects');
  });
});
