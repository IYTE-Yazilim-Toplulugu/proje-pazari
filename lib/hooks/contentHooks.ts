import { useTranslations } from 'next-intl';
import { useMutation } from '@tanstack/react-query';

import { reportContent, type ReportContentType, type ReportReason } from '@/lib/api/content';
import { useApiError } from './useApiError';
import { useToast } from './useToast';

export type { ReportContentType, ReportReason };

export interface ReportContentVariables {
  type: ReportContentType;
  id: string;
  reason: ReportReason;
}

/** Hook to flag a user or project for moderation. */
export function useReportContent() {
  const { handleError } = useApiError();
  const { success } = useToast();
  const t = useTranslations('reportContent');

  return useMutation({
    mutationFn: ({ type, id, reason }: ReportContentVariables) => reportContent(type, id, reason),
    onSuccess: () => {
      success(t('successTitle'), t('successDescription'));
    },
    onError: (error) => {
      handleError(error);
    },
  });
}
