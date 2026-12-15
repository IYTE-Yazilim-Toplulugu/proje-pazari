'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PaginationControls from './PaginationControls';
import { useAdminProjects, useDeleteAdminProject } from '@/lib/hooks/adminHooks';
import type { ProjectAdmin } from '@/lib/models/Admin';

const PAGE_SIZE = 20;

export default function AdminProjectsPanel() {
    const t = useTranslations('admin');
    const [page, setPage] = useState(0);
    const [pendingProject, setPendingProject] = useState<ProjectAdmin | null>(null);

    const { data, isLoading, error } = useAdminProjects({ page, size: PAGE_SIZE });
    const deleteMutation = useDeleteAdminProject();

    const rows = data?.content ?? [];
    const totalPages = data?.totalPages ?? 0;

    const confirmDelete = () => {
        if (!pendingProject?.projectId) return;
        deleteMutation.mutate(pendingProject.projectId);
        setPendingProject(null);
    };

    return (
        <section aria-labelledby="admin-projects-heading">
            <h2 id="admin-projects-heading">{t('projects.title')}</h2>

            {isLoading && <p>{t('projects.loading')}</p>}
            {error && <p className="text-red-600 dark:text-red-400">{t('projects.errorFetching', { message: error.message })}</p>}

            {!isLoading && !error && rows.length === 0 && <p>{t('projects.empty')}</p>}

            {rows.length > 0 && (
                <>
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr>
                                <th scope="col" className="border-b px-3 py-2">{t('projects.columns.title')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('projects.columns.owner')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('projects.columns.status')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('projects.columns.category')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('projects.columns.createdAt')}</th>
                                <th scope="col" className="border-b px-3 py-2">{t('projects.columns.actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((project) => {
                                const label = project.title ?? project.projectId ?? '';
                                return (
                                    <tr key={project.projectId}>
                                        <td className="border-b px-3 py-2">{project.title}</td>
                                        <td className="border-b px-3 py-2">
                                            {project.ownerName ?? project.ownerEmail}
                                        </td>
                                        <td className="border-b px-3 py-2">
                                            {project.status ? t(`projects.status.${project.status}`) : ''}
                                        </td>
                                        <td className="border-b px-3 py-2">{project.category}</td>
                                        <td className="border-b px-3 py-2">{project.createdAt}</td>
                                        <td className="border-b px-3 py-2">
                                            <button
                                                type="button"
                                                disabled={!project.projectId || deleteMutation.isPending}
                                                aria-label={t('projects.deleteAction', { title: label })}
                                                onClick={() => setPendingProject(project)}
                                                className="rounded bg-red-600 px-3 py-1.5 text-white hover:bg-red-700 disabled:opacity-50"
                                            >
                                                {t('projects.delete')}
                                            </button>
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
                open={pendingProject !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingProject(null);
                }}
                title={t('projects.deleteConfirmTitle')}
                description={t('projects.deleteConfirmDescription', {
                    title: pendingProject?.title ?? pendingProject?.projectId ?? '',
                })}
                onConfirm={confirmDelete}
                confirmText={t('projects.delete')}
                variant="destructive"
            />
        </section>
    );
}
