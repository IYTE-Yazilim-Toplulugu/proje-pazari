import { act, fireEvent, render, screen } from '@testing-library/react';

import AdminUsersPanel from '../AdminUsersPanel';
import {
    useAdminUsers,
    useInvalidateUserSessions,
    useUpdateAdminUser,
} from '@/lib/hooks/adminHooks';

jest.mock('next-intl', () => ({
    useTranslations: () => (key: string, values?: Record<string, unknown>) =>
        values ? `${key}:${Object.values(values).join(':')}` : key,
}));

jest.mock('@/lib/hooks/adminHooks', () => ({
    useAdminUsers: jest.fn(),
    useUpdateAdminUser: jest.fn(),
    useInvalidateUserSessions: jest.fn(),
}));

const useAdminUsersMock = useAdminUsers as jest.Mock;
const useUpdateAdminUserMock = useUpdateAdminUser as jest.Mock;
const useInvalidateUserSessionsMock = useInvalidateUserSessions as jest.Mock;
const updateMutate = jest.fn();
const sessionsMutate = jest.fn();

const page = {
    content: [
        {
            userId: 'user-1',
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ada@example.com',
            roles: ['USER'],
            isActive: true,
            createdAt: '2026-01-01T00:00:00',
        },
        {
            userId: 'user-2',
            firstName: 'Bob',
            lastName: 'Banned',
            email: 'bob@example.com',
            roles: ['USER'],
            isActive: false,
            createdAt: '2026-01-02T00:00:00',
        },
    ],
    page: 0,
    size: 20,
    totalElements: 2,
    totalPages: 1,
};

describe('AdminUsersPanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useAdminUsersMock.mockReturnValue({ data: page, isLoading: false, error: null });
        useUpdateAdminUserMock.mockReturnValue({ mutate: updateMutate, isPending: false });
        useInvalidateUserSessionsMock.mockReturnValue({ mutate: sessionsMutate, isPending: false });
    });

    it('renders users in a table with scoped headers', () => {
        render(<AdminUsersPanel />);

        screen.getAllByRole('columnheader').forEach((header) => {
            expect(header).toHaveAttribute('scope', 'col');
        });
        expect(screen.getByText('ada@example.com')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'users.banAction:Ada Lovelace' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'users.unbanAction:Bob Banned' })).toBeInTheDocument();
    });

    it('bans an active user only after confirmation', async () => {
        render(<AdminUsersPanel />);

        fireEvent.click(screen.getByRole('button', { name: 'users.banAction:Ada Lovelace' }));
        expect(await screen.findByText('users.banConfirmTitle')).toBeInTheDocument();
        expect(updateMutate).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'users.ban' }));

        expect(updateMutate).toHaveBeenCalledWith({ userId: 'user-1', isActive: false });
    });

    it('unbans a banned user directly', () => {
        render(<AdminUsersPanel />);

        fireEvent.click(screen.getByRole('button', { name: 'users.unbanAction:Bob Banned' }));

        expect(updateMutate).toHaveBeenCalledWith({ userId: 'user-2', isActive: true });
    });

    it('ends a user\'s sessions only after confirmation', async () => {
        render(<AdminUsersPanel />);

        fireEvent.click(screen.getByRole('button', { name: 'users.revokeSessionsAction:Ada Lovelace' }));
        expect(await screen.findByText('users.revokeSessionsConfirmTitle')).toBeInTheDocument();
        expect(sessionsMutate).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'users.revokeSessions' }));

        expect(sessionsMutate).toHaveBeenCalledWith('user-1');
    });

    it('debounces search input into the users query', () => {
        jest.useFakeTimers();
        try {
            render(<AdminUsersPanel />);

            fireEvent.change(screen.getByLabelText('users.searchLabel'), { target: { value: 'ada' } });
            act(() => {
                jest.advanceTimersByTime(400);
            });

            expect(useAdminUsersMock.mock.calls.at(-1)?.[0]).toEqual(
                expect.objectContaining({ search: 'ada', page: 0 }),
            );
        } finally {
            jest.useRealTimers();
        }
    });
});
