import React, { type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { user } from '../../api';
import { logoutAction } from '../../auth/actions';
import { useDeleteAccount, useLogout, useRegister } from '../authHooks';
import { useApiError } from '../useApiError';

jest.mock('../../api', () => ({
    auth: {
        register: jest.fn(),
    },
    user: {
        getCurrentUser: jest.fn(),
        deleteUser: jest.fn(),
    },
}));

jest.mock('../../auth/actions', () => ({
    loginAction: jest.fn(),
    logoutAction: jest.fn(),
}));

jest.mock('../../auth/permissions', () => ({
    getAuthContextFromUser: jest.fn(),
}));

jest.mock('../useApiError', () => ({
    useApiError: jest.fn(),
}));

jest.mock('next/navigation', () => ({
    useRouter: jest.fn(),
}));

const registerMock = jest.requireMock('../../api').auth.register as jest.Mock;
const deleteUserMock = user.deleteUser as jest.Mock;
const logoutActionMock = logoutAction as jest.Mock;
const useApiErrorMock = useApiError as jest.Mock;
const useRouterMock = useRouter as jest.Mock;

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

describe('useLogout', () => {
    const push = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        useRouterMock.mockReturnValue({ push });
        logoutActionMock.mockResolvedValue(undefined);
    });

    it('redirects to the unprefixed login route on success', async () => {
        const { queryClient, wrapper } = createWrapper();
        queryClient.setQueryData(['session'], { id: 'user-1' });

        const { result } = renderHook(() => useLogout(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync();
        });

        expect(logoutActionMock).toHaveBeenCalled();
        expect(queryClient.getQueryData(['session'])).toBeNull();
        expect(push).toHaveBeenCalledWith('/login');
    });
});

describe('useDeleteAccount', () => {
    const handleError = jest.fn();
    const push = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        useApiErrorMock.mockReturnValue({ handleError });
        useRouterMock.mockReturnValue({ push });
        logoutActionMock.mockResolvedValue(undefined);
    });

    it('clears cached auth state, clears auth cookies, and redirects to login on success', async () => {
        const { queryClient, wrapper } = createWrapper();
        const clearSpy = jest.spyOn(queryClient, 'clear');
        deleteUserMock.mockResolvedValueOnce({ code: 0, message: 'User deleted successfully' });

        const { result } = renderHook(() => useDeleteAccount(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync();
        });

        expect(deleteUserMock).toHaveBeenCalled();
        expect(clearSpy).toHaveBeenCalled();
        expect(logoutActionMock).toHaveBeenCalled();
        expect(push).toHaveBeenCalledWith('/login');
        expect(handleError).not.toHaveBeenCalled();
    });

    it('shows the error UI and preserves auth state when deletion fails', async () => {
        const { queryClient, wrapper } = createWrapper();
        const clearSpy = jest.spyOn(queryClient, 'clear');
        const error = new Error('Account deletion failed');
        deleteUserMock.mockRejectedValueOnce(error);

        const { result } = renderHook(() => useDeleteAccount(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync().catch(() => undefined);
        });

        await waitFor(() => {
            expect(handleError).toHaveBeenCalledWith(error);
        });
        expect(clearSpy).not.toHaveBeenCalled();
        expect(logoutActionMock).not.toHaveBeenCalled();
        expect(push).not.toHaveBeenCalled();
    });
});

describe('useRegister', () => {
    const push = jest.fn();
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => undefined);

    beforeEach(() => {
        jest.clearAllMocks();
        useRouterMock.mockReturnValue({ push });
    });

    afterAll(() => {
        alertSpy.mockRestore();
    });

    it('redirects to the email verification screen when the backend returns code 11', async () => {
        const { wrapper } = createWrapper();
        registerMock.mockResolvedValueOnce({
            code: 11,
            message: 'User registered successfully',
            timestamp: '2026-07-15T00:00:00',
        });

        const { result } = renderHook(() => useRegister(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({
                firstName: 'Ada',
                lastName: 'Lovelace',
                email: 'ada@std.iyte.edu.tr',
                password: 'Password123!',
            });
        });

        expect(registerMock).toHaveBeenCalledWith({
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ada@std.iyte.edu.tr',
            password: 'Password123!',
        });
        expect(alertSpy).toHaveBeenCalledWith(
            'Registration successful! Please check your email to verify your account.'
        );
        expect(push).toHaveBeenCalledWith('/register/complete?email=ada%40std.iyte.edu.tr');
    });

    it('treats code 2 as a normal successful registration and does not redirect to verification', async () => {
        const { wrapper } = createWrapper();
        registerMock.mockResolvedValueOnce({
            code: 2,
            message: 'Resource created successfully',
            timestamp: '2026-07-15T00:00:00',
        });

        const { result } = renderHook(() => useRegister(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({
                firstName: 'Ada',
                lastName: 'Lovelace',
                email: 'ada@std.iyte.edu.tr',
                password: 'Password123!',
            });
        });

        expect(registerMock).toHaveBeenCalledWith({
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ada@std.iyte.edu.tr',
            password: 'Password123!',
        });
        expect(alertSpy).toHaveBeenCalledWith(
            'Registration successful! Please check your email to verify your account.'
        );
        expect(push).toHaveBeenCalledWith('/login');
        expect(push).not.toHaveBeenCalledWith(
            expect.stringContaining('/register/complete')
        );
    });

    it('preserves the existing error flow when registration fails', async () => {
        const { wrapper } = createWrapper();
        const error = new Error('Registration failed');
        registerMock.mockRejectedValueOnce(error);

        const { result } = renderHook(() => useRegister(), { wrapper });

        await act(async () => {
            await result.current.mutateAsync({
                firstName: 'Ada',
                lastName: 'Lovelace',
                email: 'ada@std.iyte.edu.tr',
                password: 'Password123!',
            }).catch(() => undefined);
        });

        expect(registerMock).toHaveBeenCalledWith({
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ada@std.iyte.edu.tr',
            password: 'Password123!',
        });
        expect(push).not.toHaveBeenCalled();
        expect(alertSpy).not.toHaveBeenCalled();
    });
});
