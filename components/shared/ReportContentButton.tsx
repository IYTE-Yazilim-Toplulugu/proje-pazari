'use client';

import { type FormEvent, useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Flag } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useReportContent } from '@/lib/hooks/contentHooks';
import type { ReportContentType, ReportReason } from '@/lib/api/content';

const REPORT_REASONS: ReportReason[] = ['SPAM', 'INAPPROPRIATE', 'OFFENSIVE'];

export interface ReportContentButtonProps {
  type: ReportContentType;
  id: string;
  /** Owner of the flagged content (project owner for PROJECT). The button is hidden for the owner. */
  ownerId?: string | null;
}

export function ReportContentButton({ type, id, ownerId }: ReportContentButtonProps) {
  const t = useTranslations('reportContent');
  const tCommon = useTranslations('common');
  const { user } = useAuth();
  const reportContent = useReportContent();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const reasonGroupName = `report-reason-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (!user.isAuthenticated || !user.userId) {
    return null;
  }

  const currentUserId = String(user.userId);
  const isOwnProfile = type === 'USER' && currentUserId === String(id);
  const isOwnContent = ownerId != null && currentUserId === String(ownerId);
  if (isOwnProfile || isOwnContent) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason || reportContent.isPending) {
      return;
    }
    try {
      await reportContent.mutateAsync({ type, id, reason });
      setOpen(false);
      setReason('');
    } catch {
      // The hook surfaces the error via useApiError; keep the dialog open so the user can retry.
    }
  };

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Flag aria-hidden="true" />
        {t('button')}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{t('title')}</DialogTitle>
              <DialogDescription>{t('description')}</DialogDescription>
            </DialogHeader>

            <fieldset className="mt-4" disabled={reportContent.isPending}>
              <legend className="mb-2 font-medium">{t('reasonLabel')}</legend>
              <div className="space-y-2">
                {REPORT_REASONS.map((value) => (
                  <label key={value} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name={reasonGroupName}
                      value={value}
                      checked={reason === value}
                      onChange={() => setReason(value)}
                    />
                    {t(`reasons.${value}`)}
                  </label>
                ))}
              </div>
            </fieldset>

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {tCommon('cancel')}
              </Button>
              <Button type="submit" disabled={!reason || reportContent.isPending}>
                {reportContent.isPending ? t('submitting') : t('submit')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ReportContentButton;
