'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PaginationControls from './PaginationControls';
import {
    useAdminUsers,
    useInvalidateUserSessions,
    useUpdateAdminUser,
} from '@/lib/hooks/adminHooks';
import type { UserAdmin } from '@/lib/models/Admin';

const PAGE_SIZE = 20;

type PendingAction =
    | { type: 'ban'; user: UserAdmin }
    | { type: 'revokeSessions'; user: UserAdmin };

const userLabel = (user: UserAdmin) =>
    [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || user.userId || '';

export default function AdminUsersPanel() {
    const t = useTranslations('admin');
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(0);
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery);
            setPage(0);
        }, 400);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const { data, isLoading, error } = useAdminUsers({
        page,
        size: PAGE_SIZE,
        search: debouncedSearch || undefined,
    });
    const updateMutation = useUpdateAdminUser();
    const sessionsMutation = useInvalidateUserSessions();

    const rows = data?.content ?? [];
    const totalPages = data?.totalPages ?? 0;

    const confirmPendingAction = () => {
        if (!pendingAction || !pendingAction.user.userId) return;
        if (pendingAction.type === 'ban') {
            updateMutation.mutate({ userId: pendingAction.user.userId, isActive: false });
        } else {
            sessionsMutation.mutate(pendingAction.user.userId);
        }
        setPendingAction(null);
    };

    return (
        <section aria-labelledby="admin-users-heading">
            <h2 id="admin-users-heading">{t('users.title')}</h2>

            <div className="mb-4">
                <label htmlFor="admin-user-search">{t('users.searchLabel')}</label>
                <input
                    id="admin-user-search"
                    type="search"
                    placeholder={t('users.searchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="ml-2 rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
                />
            </div>

            {isLoading && <p>{t('users.loading')}</p>}
            {error && <p className="text-red-600 dark:text-red-400">{t('users.errorFetching', { message: error.message })}</p>}

            {!isLoading && !error && rows.length === 0 && <p>{t('users.empty')}</p>}

            {rows.length > 0 && (
                <>
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr>
                                <th scope="col" className="border-b px-3 py-2">{t('users.columns.name')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('users.columns.email')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('users.columns.roles')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('users.columns.status')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('users.columns.createdAt')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('users.columns.actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((user) => {
                                const label = userLabel(user);
                                const isBanned = user.isActive === false;
                                return (
                                    <tr key={user.userId}>
                                        <td className="border-b px-3 py-2">{label}</td>
                                        <td className="border-b px-3 py-2">{user.email}</td>
                                        <td className="border-b px-3 py-2">{user.roles?.join(', ')}</td>
                                        <td className="border-b px-3 py-2">
                                            {isBanned ? t('users.inactive') : t('users.active')}
                                        </td>
                                        <td className="border-b px-3 py-2">{user.createdAt}</td>
                                        <td className="border-b px-3 py-2">
                                            <div className="flex flex-wrap gap-2">
                                                {isBanned ? (
                                                    <button
                                                        type="button"
                                                        disabled={!user.userId || updateMutation.isPending}
                                                        aria-label={t('users.unbanAction', { name: label })}
                                                        onClick={() =>
                                                            user.userId &&
                                                            updateMutation.mutate({ userId: user.userId, isActive: true })
                                                        }
                                                        className="rounded bg-green-600 px-3 py-1.5 text-white hover:bg-green-700 disabled:opacity-50"
                                                    >
                                                        {t('users.unban')}
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={!user.userId || updateMutation.isPending}
                                                        aria-label={t('users.banAction', { name: label })}
                                                        onClick={() => setPendingAction({ type: 'ban', user })}
                                                        className="rounded bg-red-600 px-3 py-1.5 text-white hover:bg-red-700 disabled:opacity-50"
                                                    >
                                                        {t('users.ban')}
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    disabled={!user.userId || sessionsMutation.isPending}
                                                    aria-label={t('users.revokeSessionsAction', { name: label })}
                                                    onClick={() => setPendingAction({ type: 'revokeSessions', user })}
                                                    className="rounded bg-gray-600 px-3 py-1.5 text-white hover:bg-gray-700 disabled:opacity-50"
                                                >
                                                    {t('users.revokeSessions')}
                                                </button>
                                            </div>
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
                open={pendingAction !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingAction(null);
                }}
                title={
                    pendingAction?.type === 'revokeSessions'
                        ? t('users.revokeSessionsConfirmTitle')
                        : t('users.banConfirmTitle')
                }
                description={
                    pendingAction
                        ? pendingAction.type === 'revokeSessions'
                            ? t('users.revokeSessionsConfirmDescription', { name: userLabel(pendingAction.user) })
                            : t('users.banConfirmDescription', { name: userLabel(pendingAction.user) })
                        : ''
                }
                onConfirm={confirmPendingAction}
                confirmText={
                    pendingAction?.type === 'revokeSessions'
                        ? t('users.revokeSessions')
                        : t('users.ban')
                }
                variant="destructive"
            />
        </section>
    );
}
