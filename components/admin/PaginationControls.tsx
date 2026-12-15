'use client';

import { useTranslations } from 'next-intl';

/**
 * Prev/next controls for the zero-based admin lists.
 * `page` is the current zero-based page; `totalPages` comes from the backend page.
 */
export default function PaginationControls({
    page,
    totalPages,
    onPageChange,
}: {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}) {
    const t = useTranslations('admin');

    return (
        <div className="flex items-center justify-center gap-4">
            <button
                type="button"
                onClick={() => onPageChange(Math.max(0, page - 1))}
                disabled={page <= 0}
                aria-label={t('pagination.prev')}
                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {t('pagination.prev')}
            </button>
            <span className="text-gray-700 dark:text-gray-300">
                {t('pagination.page', { current: page + 1, total: totalPages })}
            </span>
            <button
                type="button"
                onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                aria-label={t('pagination.next')}
                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {t('pagination.next')}
            </button>
        </div>
    );
}
