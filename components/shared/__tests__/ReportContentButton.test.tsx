import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import ReportContentButton from '../ReportContentButton';
import { useAuth } from '@/lib/contexts/AuthContext';
import { reportContent } from '@/lib/api/content';

jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/lib/api/content', () => ({
  reportContent: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => {
    const messages: Record<string, Record<string, string>> = {
      reportContent: {
        button: 'Report',
        title: 'Report content',
        description: 'Choose a reason.',
        reasonLabel: 'Reason for report',
        'reasons.SPAM': 'Spam',
        'reasons.INAPPROPRIATE': 'Inappropriate content',
        'reasons.OFFENSIVE': 'Offensive content',
        submit: 'Submit report',
        submitting: 'Submitting...',
        successTitle: 'Report submitted',
        successDescription: 'Your report has been received.',
      },
      common: { cancel: 'Cancel' },
    };
    return messages[namespace]?.[key] ?? key;
  },
}));

const useAuthMock = useAuth as jest.Mock;
const reportContentMock = reportContent as jest.Mock;

function renderButton(props: React.ComponentProps<typeof ReportContentButton>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ReportContentButton {...props} />
    </QueryClientProvider>,
  );
}

function mockAuth(user: { isAuthenticated: boolean; userId?: string }) {
  useAuthMock.mockReturnValue({ user, isLoading: false });
}

describe('ReportContentButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    reportContentMock.mockResolvedValue({ code: 0, message: 'Flag created' });
  });

  it('is hidden for guests', () => {
    mockAuth({ isAuthenticated: false });

    renderButton({ type: 'PROJECT', id: 'project-1', ownerId: 'owner-1' });

    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
  });

  it('is hidden for the project owner', () => {
    mockAuth({ isAuthenticated: true, userId: 'me' });

    renderButton({ type: 'PROJECT', id: 'project-1', ownerId: 'me' });

    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
  });

  it('is hidden for the user themselves', () => {
    mockAuth({ isAuthenticated: true, userId: 'me' });

    renderButton({ type: 'USER', id: 'me' });

    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
  });

  it('submits the selected reason for a non-owner', async () => {
    mockAuth({ isAuthenticated: true, userId: 'me' });

    renderButton({ type: 'PROJECT', id: 'project-1', ownerId: 'owner-1' });

    fireEvent.click(screen.getByRole('button', { name: 'Report' }));

    expect(await screen.findByText('Reason for report')).toBeInTheDocument();
    expect(screen.getByLabelText('Spam')).toBeInTheDocument();
    expect(screen.getByLabelText('Inappropriate content')).toBeInTheDocument();
    expect(screen.getByLabelText('Offensive content')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit report' })).toBeDisabled();

    fireEvent.click(screen.getByLabelText('Offensive content'));
    expect(screen.getByRole('button', { name: 'Submit report' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Submit report' }));

    await waitFor(() => {
      expect(reportContentMock).toHaveBeenCalledWith('PROJECT', 'project-1', 'OFFENSIVE');
    });
  });
});
