import { mutator } from './base';
import { apiModel } from '@/lib/models';

export type ReportContentType = 'USER' | 'PROJECT';
export type ReportReason = 'SPAM' | 'INAPPROPRIATE' | 'OFFENSIVE';

/** [POST] /api/v1/content/flags/{type}/{id} - Flag a user or project for moderation. Session required. */
export async function reportContent(type: ReportContentType, id: string, reason: ReportReason) {
  return mutator(
    `/api/v1/content/flags/${type}/${encodeURIComponent(id)}`,
    'post',
    apiModel.BasicResponseSchema,
    { arg: { reason } },
  );
}
