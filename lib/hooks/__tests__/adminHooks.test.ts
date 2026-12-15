import React, { type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { admin } from '../../api';
import {
    useAdminProjects,
    useAdminUsers,
    useChangeFeature,
    useDeleteAdminProject,
    useFlaggedContent,
    useInvalidateUserSessions,
    useReviewFlaggedContent,
    useUpdateAdminUser,
} from '../adminHooks';
import { useApiError } from '../useApiError';
import { useToast } from '../useToast';

jest.mock('../../api', () => ({
    admin: {
        getFeatures: jest.fn(),
        changeFeature: jest.fn(),
        getFlaggedContent: jest.fn(),
        reviewFlaggedContent: jest.fn(),
        getAdminUsers: jest.fn(),
        updateAdminUser: jest.fn(),
        invalidateUserSessions: jest.fn(),
        getAdminProjects: jest.fn(),
        deleteAdminProject: jest.fn(),
    },
}));

jest.mock('../useToast', () => ({
    useToast: jest.fn(),
}));

jest.mock('../useApiError', () => ({
    useApiError: jest.fn(),
}));

jest.mock('next-intl', () => ({
    useTranslations: () => (key: string) => {
        const messages: Record<string, string> = {
            featureUpdateErrorTitle: 'Feature flag update failed',
            featureUpdateErrorDescription: 'Please try updating the feature flag again.',
        };

        return messages[key] ?? key;
    },
}));

const changeFeatureMock = admin.changeFeature as jest.Mock;
const useToastMock = useToast as jest.Mock;
const useApiErrorMock = useApiError as jest.Mock;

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

describe('useChangeFeature', () => {
    const showError = jest.fn();
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.clearAllMocks();
        useToastMock.mockReturnValue({ error: showError });
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
    });

    it('invalidates the features query when the feature flag update succeeds', async () => {
        const { queryClient, wrapper } = createWrapper();
        const invalidateQueriesSpy = jest.spyOn(queryClient, 'invalidateQueries');
        changeFeatureMock.mockResolvedValueOnce({ code: 0 });

        const { result } = renderHook(() => useChangeFeature(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({ key: 'Feed', enabled: true });
        });

        expect(changeFeatureMock).toHaveBeenCalledWith({ key: 'Feed', enabled: true });
        expect(invalidateQueriesSpy).toHaveBeenCalledWith({ queryKey: ['features'] });
        expect(showError).not.toHaveBeenCalled();
    });

    it('shows visible toast feedback and logs when the feature flag update fails', async () => {
        const { wrapper } = createWrapper();
        const error = new Error('Backend rejected the update');
        changeFeatureMock.mockRejectedValueOnce(error);

        const { result } = renderHook(() => useChangeFeature(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({ key: 'Feed', enabled: false }).catch(() => undefined);
        });

        await waitFor(() => {
            expect(showError).toHaveBeenCalledWith(
                'Feature flag update failed',
                'Backend rejected the update',
            );
        });
        expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to change feature:', error);
    });

    it('uses a generic toast description when the mutation error has no message', async () => {
        const { wrapper } = createWrapper();
        changeFeatureMock.mockRejectedValueOnce('request failed');

        const { result } = renderHook(() => useChangeFeature(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({ key: 'Feed', enabled: false }).catch(() => undefined);
        });

        await waitFor(() => {
            expect(showError).toHaveBeenCalledWith(
                'Feature flag update failed',
                'Please try updating the feature flag again.',
            );
        });
        expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to change feature:', 'request failed');
    });
});

describe('admin list queries', () => {
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.clearAllMocks();
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
    });

    it('useFlaggedContent forwards page/size/status params to the API', async () => {
        const { wrapper } = createWrapper();
        const getFlaggedContentMock = admin.getFlaggedContent as jest.Mock;
        getFlaggedContentMock.mockResolvedValueOnce({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 });

        const { result } = renderHook(() => useFlaggedContent({ page: 0, size: 50, status: 'PENDING' }), { wrapper });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(getFlaggedContentMock).toHaveBeenCalledWith({ page: 0, size: 50, status: 'PENDING' });
    });

    it('useAdminUsers forwards page/size/search params to the API', async () => {
        const { wrapper } = createWrapper();
        const getAdminUsersMock = admin.getAdminUsers as jest.Mock;
        getAdminUsersMock.mockResolvedValueOnce({ content: [], page: 1, size: 20, totalElements: 0, totalPages: 0 });

        const { result } = renderHook(() => useAdminUsers({ page: 1, size: 20, search: 'john' }), { wrapper });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(getAdminUsersMock).toHaveBeenCalledWith({ page: 1, size: 20, search: 'john' });
    });

    it('useAdminProjects forwards page/size params to the API', async () => {
        const { wrapper } = createWrapper();
        const getAdminProjectsMock = admin.getAdminProjects as jest.Mock;
        getAdminProjectsMock.mockResolvedValueOnce({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 });

        const { result } = renderHook(() => useAdminProjects({ page: 0, size: 50 }), { wrapper });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(getAdminProjectsMock).toHaveBeenCalledWith({ page: 0, size: 50 });
    });
});

describe('admin mutations', () => {
    const handleError = jest.fn();
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.clearAllMocks();
        useApiErrorMock.mockReturnValue({ handleError });
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
    });

    it('useReviewFlaggedContent reviews a flag and invalidates the flagged-content list', async () => {
        const { queryClient, wrapper } = createWrapper();
        const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
        const reviewMock = admin.reviewFlaggedContent as jest.Mock;
        reviewMock.mockResolvedValueOnce({ code: 0 });

        const { result } = renderHook(() => useReviewFlaggedContent(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({ flagId: 'flag-1', action: 'REMOVE', reviewNote: 'spam' });
        });

        expect(reviewMock).toHaveBeenCalledWith('flag-1', { action: 'REMOVE', reviewNote: 'spam' });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['admin-flagged-content'] });
        expect(handleError).not.toHaveBeenCalled();
    });

    it('useUpdateAdminUser bans via isActive=false and invalidates the admin user list', async () => {
        const { queryClient, wrapper } = createWrapper();
        const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
        const updateMock = admin.updateAdminUser as jest.Mock;
        updateMock.mockResolvedValueOnce({ code: 0 });

        const { result } = renderHook(() => useUpdateAdminUser(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({ userId: 'user-1', isActive: false });
        });

        expect(updateMock).toHaveBeenCalledWith('user-1', { isActive: false });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['admin-users'] });
        expect(handleError).not.toHaveBeenCalled();
    });

    it('useInvalidateUserSessions revokes sessions without invalidating any list', async () => {
        const { queryClient, wrapper } = createWrapper();
        const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
        const sessionsMock = admin.invalidateUserSessions as jest.Mock;
        sessionsMock.mockResolvedValueOnce({ code: 0 });

        const { result } = renderHook(() => useInvalidateUserSessions(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync('user-1');
        });

        expect(sessionsMock).toHaveBeenCalledWith('user-1');
        expect(invalidateSpy).not.toHaveBeenCalled();
        expect(handleError).not.toHaveBeenCalled();
    });

    it('useDeleteAdminProject deletes a project and invalidates the admin project list', async () => {
        const { queryClient, wrapper } = createWrapper();
        const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
        const deleteMock = admin.deleteAdminProject as jest.Mock;
        deleteMock.mockResolvedValueOnce({ code: 0 });

        const { result } = renderHook(() => useDeleteAdminProject(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync('project-1');
        });

        expect(deleteMock).toHaveBeenCalledWith('project-1');
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['admin-projects'] });
        expect(handleError).not.toHaveBeenCalled();
    });

    it('surfaces review failures via useApiError, logs, and skips invalidation', async () => {
        const { queryClient, wrapper } = createWrapper();
        const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
        const reviewMock = admin.reviewFlaggedContent as jest.Mock;
        const error = new Error('Flag not found');
        reviewMock.mockRejectedValueOnce(error);

        const { result } = renderHook(() => useReviewFlaggedContent(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({ flagId: 'missing', action: 'APPROVE' }).catch(() => undefined);
        });

        await waitFor(() => {
            expect(handleError).toHaveBeenCalledWith(error);
        });
        expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to review flagged content:', error);
        expect(invalidateSpy).not.toHaveBeenCalled();
    });

    it('surfaces project-delete failures via useApiError and logs', async () => {
        const { wrapper } = createWrapper();
        const deleteMock = admin.deleteAdminProject as jest.Mock;
        const error = new Error('Project not found');
        deleteMock.mockRejectedValueOnce(error);

        const { result } = renderHook(() => useDeleteAdminProject(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync('missing-project').catch(() => undefined);
        });

        await waitFor(() => {
            expect(handleError).toHaveBeenCalledWith(error);
        });
        expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to delete project:', error);
    });
});
