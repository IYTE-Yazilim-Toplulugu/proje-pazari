import React, { type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { reportContent } from '../../api/content';
import { useReportContent } from '../contentHooks';
import { useApiError } from '../useApiError';
import { useToast } from '../useToast';

jest.mock('../../api/content', () => ({
  reportContent: jest.fn(),
}));

jest.mock('../useApiError', () => ({
  useApiError: jest.fn(),
}));

jest.mock('../useToast', () => ({
  useToast: jest.fn(),
}));

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

const reportContentMock = reportContent as jest.Mock;
const useApiErrorMock = useApiError as jest.Mock;
const useToastMock = useToast as jest.Mock;

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper };
};

describe('useReportContent', () => {
  const handleError = jest.fn();
  const success = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useApiErrorMock.mockReturnValue({ handleError });
    useToastMock.mockReturnValue({ success });
  });

  it('calls reportContent and shows a success toast on success', async () => {
    const { wrapper } = createWrapper();
    reportContentMock.mockResolvedValueOnce({ code: 0, message: 'Flag created' });

    const { result } = renderHook(() => useReportContent(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ type: 'PROJECT', id: 'project-1', reason: 'SPAM' });
    });

    expect(reportContentMock).toHaveBeenCalledWith('PROJECT', 'project-1', 'SPAM');
    expect(success).toHaveBeenCalledWith('successTitle', 'successDescription');
    expect(handleError).not.toHaveBeenCalled();
  });

  it('surfaces errors via useApiError and does not show a success toast', async () => {
    const { wrapper } = createWrapper();
    const error = new Error('Report failed');
    reportContentMock.mockRejectedValueOnce(error);

    const { result } = renderHook(() => useReportContent(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ type: 'USER', id: 'user-1', reason: 'INAPPROPRIATE' }).catch(() => undefined);
    });

    await waitFor(() => {
      expect(handleError).toHaveBeenCalledWith(error);
    });
    expect(success).not.toHaveBeenCalled();
  });
});
