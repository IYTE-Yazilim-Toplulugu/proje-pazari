import { fireEvent, render, screen } from '@testing-library/react';

import AdminProjectsPanel from '../AdminProjectsPanel';
import { useAdminProjects, useDeleteAdminProject } from '@/lib/hooks/adminHooks';

jest.mock('next-intl', () => ({
    useTranslations: () => (key: string, values?: Record<string, unknown>) =>
        values ? `${key}:${Object.values(values).join(':')}` : key,
}));

jest.mock('@/lib/hooks/adminHooks', () => ({
    useAdminProjects: jest.fn(),
    useDeleteAdminProject: jest.fn(),
}));

const useAdminProjectsMock = useAdminProjects as jest.Mock;
const useDeleteAdminProjectMock = useDeleteAdminProject as jest.Mock;
const mutate = jest.fn();

describe('AdminProjectsPanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useAdminProjectsMock.mockReturnValue({
            data: {
                content: [
                    {
                        projectId: 'project-1',
                        title: 'Chatbot',
                        ownerName: 'Ada Lovelace',
                        status: 'OPEN',
                        category: 'AI',
                        createdAt: '2026-01-01T00:00:00',
                    },
                ],
                page: 0,
                size: 20,
                totalElements: 1,
                totalPages: 1,
            },
            isLoading: false,
            error: null,
        });
        useDeleteAdminProjectMock.mockReturnValue({ mutate, isPending: false });
    });

    it('renders projects in a table with scoped headers', () => {
        render(<AdminProjectsPanel />);

        screen.getAllByRole('columnheader').forEach((header) => {
            expect(header).toHaveAttribute('scope', 'col');
        });
        expect(screen.getByText('Chatbot')).toBeInTheDocument();
        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    });

    it('deletes a project only after confirmation', async () => {
        render(<AdminProjectsPanel />);

        fireEvent.click(screen.getByRole('button', { name: 'projects.deleteAction:Chatbot' }));
        expect(await screen.findByText('projects.deleteConfirmTitle')).toBeInTheDocument();
        expect(mutate).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'projects.delete' }));

        expect(mutate).toHaveBeenCalledWith('project-1');
    });
});
