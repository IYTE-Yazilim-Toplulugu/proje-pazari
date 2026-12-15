import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import AdminPage from '../page';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useRouter } from 'next/navigation';

jest.mock('next-intl', () => ({
    useTranslations: () => (key: string, values?: Record<string, unknown>) =>
        values ? `${key}:${Object.values(values).join(':')}` : key,
}));

jest.mock('@/lib/contexts/AuthContext', () => ({
    useAuth: jest.fn(),
}));

jest.mock('next/navigation', () => ({
    useRouter: jest.fn(),
}));

jest.mock('@/lib/hooks/adminHooks', () => ({
    useFeatures: jest.fn(),
    useChangeFeature: jest.fn(),
    useFlaggedContent: jest.fn(),
    useReviewFlaggedContent: jest.fn(),
    useAdminUsers: jest.fn(),
    useUpdateAdminUser: jest.fn(),
    useInvalidateUserSessions: jest.fn(),
    useAdminProjects: jest.fn(),
    useDeleteAdminProject: jest.fn(),
}));

const useAuthMock = useAuth as jest.Mock;
const useRouterMock = useRouter as jest.Mock;
const replace = jest.fn();

const emptyPage = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

describe('AdminPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useRouterMock.mockReturnValue({ replace });
        const hooks = jest.requireMock('@/lib/hooks/adminHooks') as Record<string, jest.Mock>;
        hooks.useFeatures.mockReturnValue({ data: [], isLoading: false, error: null });
        hooks.useChangeFeature.mockReturnValue({ mutate: jest.fn(), isPending: false });
        hooks.useFlaggedContent.mockReturnValue({ data: emptyPage, isLoading: false, error: null });
        hooks.useReviewFlaggedContent.mockReturnValue({ mutate: jest.fn(), isPending: false });
        hooks.useAdminUsers.mockReturnValue({ data: emptyPage, isLoading: false, error: null });
        hooks.useUpdateAdminUser.mockReturnValue({ mutate: jest.fn(), isPending: false });
        hooks.useInvalidateUserSessions.mockReturnValue({ mutate: jest.fn(), isPending: false });
        hooks.useAdminProjects.mockReturnValue({ data: emptyPage, isLoading: false, error: null });
        hooks.useDeleteAdminProject.mockReturnValue({ mutate: jest.fn(), isPending: false });
    });

    it('redirects to login without the admin permission', () => {
        useAuthMock.mockReturnValue({ hasPermission: () => false, isLoading: false });

        render(<AdminPage />);

        expect(screen.getByText('verifyingAccess')).toBeInTheDocument();
        expect(replace).toHaveBeenCalledWith('/login');
    });

    it('mounts only the active tab panel when switching tabs', async () => {
        useAuthMock.mockReturnValue({ hasPermission: () => true, isLoading: false });

        render(<AdminPage />);

        expect(screen.getByRole('heading', { name: 'title' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'featureFlags' })).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'users.title' })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('tab', { name: 'users.title' }));
        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'users.title' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('tab', { name: 'projects.title' }));
        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'projects.title' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('tab', { name: 'flagged.title' }));
        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'flagged.title' })).toBeInTheDocument();
        });
    });
});
