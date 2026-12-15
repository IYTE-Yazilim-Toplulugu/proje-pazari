'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PaginationControls from './PaginationControls';
import { useFlaggedContent, useReviewFlaggedContent } from '@/lib/hooks/adminHooks';

const PAGE_SIZE = 20;
const STATUSES = ['PENDING', 'APPROVED', 'REMOVED'] as const;

type PendingReview = {
    flagId: string;
    label: string;
    action: 'APPROVE' | 'REMOVE';
};

export default function FlaggedContentPanel() {
    const t = useTranslations('admin');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(0);
    const [pendingReview, setPendingReview] = useState<PendingReview | null>(null);

    const { data, isLoading, error } = useFlaggedContent({
        page,
        size: PAGE_SIZE,
        status: statusFilter || undefined,
    });
    const reviewMutation = useReviewFlaggedContent();

    const rows = data?.content ?? [];
    const totalPages = data?.totalPages ?? 0;

    const confirmReview = () => {
        if (!pendingReview) return;
        reviewMutation.mutate({ flagId: pendingReview.flagId, action: pendingReview.action });
        setPendingReview(null);
    };

    return (
        <section aria-labelledby="admin-flagged-heading">
            <h2 id="admin-flagged-heading">{t('flagged.title')}</h2>

            <div className="mb-4 flex items-center gap-2">
                <label htmlFor="flagged-status-filter">{t('flagged.filterLabel')}</label>
                <select
                    id="flagged-status-filter"
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setPage(0);
                    }}
                    className="rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
                >
                    <option value="">{t('flagged.allStatuses')}</option>
                    {STATUSES.map((status) => (
                        <option key={status} value={status}>
                            {t(`flagged.status.${status}`)}
                        </option>
                    ))}
                </select>
            </div>

            {isLoading && <p>{t('flagged.loading')}</p>}
            {error && <p className="text-red-600 dark:text-red-400">{t('flagged.errorFetching', { message: error.message })}</p>}

            {!isLoading && !error && rows.length === 0 && <p>{t('flagged.empty')}</p>}

            {rows.length > 0 && (
                <>
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr>
                                <th scope="col" className="border-b px-3 py-2">{t('flagged.columns.contentType')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('flagged.columns.content')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('flagged.columns.reason')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('flagged.columns.reportedBy')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('flagged.columns.status')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('flagged.columns.createdAt')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('flagged.columns.actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((flag) => {
                                const label = flag.contentId ?? flag.id ?? '';
                                const isPending = flag.status === 'PENDING';
                                return (
                                    <tr key={flag.id}>
                                        <td className="border-b px-3 py-2">{flag.contentType}</td>
                                        <td className="border-b px-3 py-2">{flag.contentId}</td>
                                        <td className="border-b px-3 py-2">{flag.reason}</td>
                                        <td className="border-b px-3 py-2">{flag.reportedBy}</td>
                                        <td className="border-b px-3 py-2">
                                            {flag.status ? t(`flagged.status.${flag.status}`) : ''}
                                        </td>
                                        <td className="border-b px-3 py-2">{flag.createdAt}</td>
                                        <td className="border-b px-3 py-2">
                                            {isPending && flag.id && (
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={reviewMutation.isPending}
                                                        aria-label={t('flagged.approveAction', { id: label })}
                                                        onClick={() => setPendingReview({ flagId: flag.id as string, label, action: 'APPROVE' })}
                                                        className="rounded bg-green-600 px-3 py-1.5 text-white hover:bg-green-700 disabled:opacity-50"
                                                    >
                                                        {t('flagged.approve')}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={reviewMutation.isPending}
                                                        aria-label={t('flagged.removeAction', { id: label })}
                                                        onClick={() => setPendingReview({ flagId: flag.id as string, label, action: 'REMOVE' })}
                                                        className="rounded bg-red-600 px-3 py-1.5 text-white hover:bg-red-700 disabled:opacity-50"
                                                    >
                                                        {t('flagged.remove')}
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    <div className="mt-4">
                        <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
                    </div>
                </>
            )}

            <ConfirmDialog
                open={pendingReview !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingReview(null);
                }}
                title={pendingReview?.action === 'REMOVE' ? t('flagged.removeConfirmTitle') : t('flagged.approveConfirmTitle')}
                description={
                    pendingReview
                        ? pendingReview.action === 'REMOVE'
                            ? t('flagged.removeConfirmDescription', { id: pendingReview.label })
                            : t('flagged.approveConfirmDescription', { id: pendingReview.label })
                        : ''
                }
                onConfirm={confirmReview}
                confirmText={pendingReview?.action === 'REMOVE' ? t('flagged.remove') : t('flagged.approve')}
                variant={pendingReview?.action === 'REMOVE' ? 'destructive' : 'default'}
            />
        </section>
    );
}
