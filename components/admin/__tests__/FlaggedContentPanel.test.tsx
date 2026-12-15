import { fireEvent, render, screen } from '@testing-library/react';

import FlaggedContentPanel from '../FlaggedContentPanel';
import { useFlaggedContent, useReviewFlaggedContent } from '@/lib/hooks/adminHooks';

jest.mock('next-intl', () => ({
    useTranslations: () => (key: string, values?: Record<string, unknown>) =>
        values ? `${key}:${Object.values(values).join(':')}` : key,
}));

jest.mock('@/lib/hooks/adminHooks', () => ({
    useFlaggedContent: jest.fn(),
    useReviewFlaggedContent: jest.fn(),
}));

const useFlaggedContentMock = useFlaggedContent as jest.Mock;
const useReviewFlaggedContentMock = useReviewFlaggedContent as jest.Mock;
const mutate = jest.fn();

const page = {
    content: [
        {
            id: 'flag-1',
            contentType: 'PROJECT',
            contentId: 'proj-9',
            reason: 'spam',
            reportedBy: 'user-2',
            status: 'PENDING',
            createdAt: '2026-01-01T00:00:00',
        },
        {
            id: 'flag-2',
            contentType: 'USER',
            contentId: 'user-9',
            reason: 'abuse',
            reportedBy: 'user-3',
            status: 'APPROVED',
            createdAt: '2026-01-02T00:00:00',
        },
    ],
    page: 0,
    size: 20,
    totalElements: 41,
    totalPages: 3,
};

describe('FlaggedContentPanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useFlaggedContentMock.mockReturnValue({ data: page, isLoading: false, error: null });
        useReviewFlaggedContentMock.mockReturnValue({ mutate, isPending: false });
    });

    it('renders a table with scoped headers and actions only for pending reports', () => {
        render(<FlaggedContentPanel />);

        const headers = screen.getAllByRole('columnheader');
        expect(headers.length).toBeGreaterThan(0);
        headers.forEach((header) => {
            expect(header).toHaveAttribute('scope', 'col');
        });

        expect(screen.getByRole('button', { name: 'flagged.approveAction:proj-9' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'flagged.removeAction:proj-9' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'flagged.approveAction:user-9' })).not.toBeInTheDocument();
    });

    it('approves a pending report only after confirmation', async () => {
        render(<FlaggedContentPanel />);

        fireEvent.click(screen.getByRole('button', { name: 'flagged.approveAction:proj-9' }));
        expect(await screen.findByText('flagged.approveConfirmTitle')).toBeInTheDocument();
        expect(mutate).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'flagged.approve' }));

        expect(mutate).toHaveBeenCalledWith({ flagId: 'flag-1', action: 'APPROVE' });
    });

    it('refetches with the chosen status filter and the next page', () => {
        render(<FlaggedContentPanel />);

        fireEvent.change(screen.getByLabelText('flagged.filterLabel'), { target: { value: 'APPROVED' } });
        expect(useFlaggedContentMock.mock.calls.at(-1)?.[0]).toEqual(
            expect.objectContaining({ status: 'APPROVED', page: 0 }),
        );

        fireEvent.click(screen.getByRole('button', { name: 'pagination.next' }));
        expect(useFlaggedContentMock.mock.calls.at(-1)?.[0]).toEqual(
            expect.objectContaining({ page: 1 }),
        );
    });
});
