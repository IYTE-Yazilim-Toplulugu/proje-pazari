import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProjectForm from '../ProjectForm';

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const translations: Record<string, string> = {
      projectName: 'Project name',
      description: 'Project description',
      summary: 'Summary',
      maxTeamSize: 'Maximum team size',
      requiredSkills: 'Required skills',
      requiredSkillsHint: 'Separate skills with commas.',
      category: 'Category',
      submitting: 'Saving...',
      cancel: 'Cancel',
    };
    return translations[key] ?? key;
  },
}));

describe('ProjectForm', () => {
  it('renders a labelled input for every field', () => {
    render(<ProjectForm onSubmit={jest.fn()} submitLabel="Create project" />);

    expect(screen.getByLabelText(/project name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/project description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/summary/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/maximum team size/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/required skills/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.getByText(/separate skills with commas/i)).toBeInTheDocument();
  });

  it('submits parsed values, splitting the comma-separated skills and dropping empty optionals', async () => {
    const onSubmit = jest.fn();
    render(<ProjectForm onSubmit={onSubmit} submitLabel="Create project" />);

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: 'New Project' },
    });
    fireEvent.change(screen.getByLabelText(/project description/i), {
      target: { value: 'A project description long enough.' },
    });
    fireEvent.change(screen.getByLabelText(/maximum team size/i), {
      target: { value: '5' },
    });
    fireEvent.change(screen.getByLabelText(/required skills/i), {
      target: { value: 'React, TypeScript, , Next.js' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create project/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({
      projectName: 'New Project',
      description: 'A project description long enough.',
      summary: undefined,
      maxTeamSize: 5,
      requiredSkills: ['React', 'TypeScript', 'Next.js'],
      category: undefined,
    });
  });

  it('shows a translated boundary error linked to the field with aria-describedby', async () => {
    const onSubmit = jest.fn();
    render(<ProjectForm onSubmit={onSubmit} submitLabel="Create project" />);

    const nameInput = screen.getByLabelText(/project name/i);
    fireEvent.change(nameInput, { target: { value: 'ab' } });
    fireEvent.change(screen.getByLabelText(/project description/i), {
      target: { value: 'A project description long enough.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create project/i }));

    await waitFor(() => {
      expect(screen.getByText('errors.projectNameTooShort')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAttribute('aria-describedby', 'projectName-error');
  });

  it('prefills initial values and submits edits with the existing skills', async () => {
    const onSubmit = jest.fn();
    render(
      <ProjectForm
        initialValues={{
          projectName: 'Existing Project',
          description: 'An existing project description.',
          summary: 'Existing summary',
          maxTeamSize: 3,
          requiredSkills: ['React', 'TypeScript'],
          category: 'Web Development',
        }}
        onSubmit={onSubmit}
        submitLabel="Save changes"
      />,
    );

    expect(screen.getByLabelText(/project name/i)).toHaveValue('Existing Project');
    expect(screen.getByLabelText(/required skills/i)).toHaveValue('React, TypeScript');

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: 'Renamed Project' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      projectName: 'Renamed Project',
      requiredSkills: ['React', 'TypeScript'],
      maxTeamSize: 3,
    });
  });

  it('calls onCancel without submitting', async () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    render(
      <ProjectForm onSubmit={onSubmit} onCancel={onCancel} submitLabel="Create project" />,
    );

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    expect(onCancel).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
