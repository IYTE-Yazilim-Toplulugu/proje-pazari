"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import StructuredData from '@/components/seo/StructuredData';
import ApplicationsList from '@/components/projects/ApplicationsList';
import ProjectForm from '@/components/projects/ProjectForm';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { useToast } from '@/lib/hooks/useToast';
import { useApiError } from '@/lib/hooks/useApiError';
import { useSession } from '@/lib/hooks/authHooks';
import {
  useDeleteProject,
  useProjectApplications,
  useProjectDetail,
  useUpdateApplicationStatus,
  useUpdateProject,
  useUpdateProjectStatus,
} from '@/lib/hooks/projectHooks';
import { ProjectApplicationStatusEnum, ProjectStatusEnum } from '@/lib/models';
import type { ProjectApplicationStatus, ProjectForm as ProjectFormValues, ProjectStatus } from '@/lib/models';

type ProjectDetailClientProps = {
  projectId: string;
};

export default function ProjectDetailClient({ projectId }: ProjectDetailClientProps) {
  const t = useTranslations('projects');
  const router = useRouter();
  const { success } = useToast();
  const { handleError } = useApiError();
  const { data: project, isLoading, error } = useProjectDetail(projectId);
  const { data: session, isLoading: isSessionLoading } = useSession();

  const isOwner = !!session?.userId && !!project && String(session.userId) === project.ownerId;

  useEffect(() => {
    if (!isSessionLoading && !isLoading && project && !isOwner) {
      router.replace(`/projects/${projectId}`);
    }
  }, [isSessionLoading, isLoading, project, isOwner, projectId, router]);

  const {
    data: applications = [],
    isLoading: applicationsLoading,
    isError: applicationsError,
  } = useProjectApplications(projectId, isOwner);

  const reviewMutation = useUpdateApplicationStatus(projectId);
  const statusMutation = useUpdateProjectStatus(projectId);
  const updateMutation = useUpdateProject();
  const deleteMutation = useDeleteProject();
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleReview = async (
    applicationId: string,
    status: Extract<ProjectApplicationStatus, 'APPROVED' | 'REJECTED'>,
  ) => {
    try {
      await reviewMutation.mutateAsync({ applicationId, status });
      success(
        status === ProjectApplicationStatusEnum.enum.APPROVED
          ? t('applications.approvedTitle')
          : t('applications.rejectedTitle'),
        t('applications.updateDescription'),
      );
    } catch (mutationError) {
      handleError(mutationError);
    }
  };

  const handleUpdate = async (values: ProjectFormValues) => {
    try {
      await updateMutation.mutateAsync({ projectId, payload: values });
      success(t('updatedTitle'), t('updatedDescription'));
      setIsEditing(false);
    } catch (mutationError) {
      handleError(mutationError);
    }
  };

  const handleDelete = async () => {
    setShowDeleteDialog(false);
    try {
      await deleteMutation.mutateAsync(projectId);
      success(t('deleteProject.successTitle'), t('deleteProject.successDescription'));
      router.push('/my-projects');
    } catch (mutationError) {
      handleError(mutationError);
    }
  };

  const handleStatusChange = async (status: ProjectStatus) => {
    try {
      await statusMutation.mutateAsync(status);
      success(t(`status.${status}`), '');
    } catch (mutationError) {
      handleError(mutationError);
    }
  };

  const nextStatuses: Record<string, ProjectStatus[]> = {
    DRAFT: [ProjectStatusEnum.enum.OPEN, ProjectStatusEnum.enum.CANCELLED],
    OPEN: [ProjectStatusEnum.enum.IN_PROGRESS, ProjectStatusEnum.enum.CANCELLED],
    IN_PROGRESS: [ProjectStatusEnum.enum.COMPLETED, ProjectStatusEnum.enum.CANCELLED],
    COMPLETED: [],
    CANCELLED: [],
  };

  if (isLoading || isSessionLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <div className="space-y-4 animate-pulse">
            <div className="h-8 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-4 w-1/4 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-32 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-red-600 dark:text-red-400">{t('loadingError')}</p>
        <button
          onClick={() => router.push('/my-projects')}
          className="mt-4 text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
        >
          {t('prevPage')}
        </button>
      </div>
    );
  }

  if (!isOwner) {
    return null;
  }

  const projectSchema = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.projectName,
    description: project.description,
    author: { '@type': 'Person', name: project.ownerName },
    dateCreated: project.createdAt,
  };

  return (
    <>
      <StructuredData data={projectSchema} />
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <button
            onClick={() => router.push('/my-projects')}
            className="mb-6 flex items-center gap-2 text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
          >
            ← {t('prevPage')}
          </button>

          <div className="mb-6 rounded-lg bg-white p-8 shadow-md dark:bg-gray-800">
            {isEditing ? (
              <div>
                <h2 className="mb-6 text-2xl font-bold text-gray-900 dark:text-white">
                  {t('form.editTitle')}
                </h2>
                <ProjectForm
                  initialValues={project}
                  onSubmit={handleUpdate}
                  onCancel={() => setIsEditing(false)}
                  isSubmitting={updateMutation.isPending}
                  submitLabel={t('form.editSubmit')}
                />
              </div>
            ) : (
              <>
            <div className="mb-6 flex items-start justify-between">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{project.projectName}</h1>
              <select
                value={project.status ?? ''}
                onChange={(e) => handleStatusChange(e.target.value as ProjectStatus)}
                disabled={statusMutation.isPending}
                className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1 text-sm font-medium text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value={project.status ?? ''} disabled>
                  {t(`status.${project.status}`)}
                </option>
                {(nextStatuses[project.status ?? ''] ?? []).map((status) => (
                  <option key={status} value={status}>
                    {t(`status.${status}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-6 flex gap-3">
              <button
                onClick={() => setIsEditing(true)}
                className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1 text-sm font-medium text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-600"
              >
                {t('form.editTitle')}
              </button>
              <button
                onClick={() => setShowDeleteDialog(true)}
                disabled={deleteMutation.isPending}
                className="rounded-lg bg-red-600 px-3 py-1 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('deleteProject.button')}
              </button>
            </div>

            <div className="mb-10">
              <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">{t('details.description')}</h2>
              <div className="prose max-w-none dark:prose-invert">{project.description}</div>
            </div>

            {project.requiredSkills?.length ? (
              <div className="mb-6">
                <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">{t('details.requirements')}</h2>
                <div className="flex flex-wrap gap-2">
                  {project.requiredSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-[color-mix(in_oklab,var(--color-primary)_16%,white)] px-3 py-1 text-sm text-[var(--color-primary-dark)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-6 border-t border-gray-200 pt-6 dark:border-gray-700">
              <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">{t('details.applications')}</h2>
              {applicationsError ? (
                <p className="text-sm text-red-600 dark:text-red-400">{t('loadingError')}</p>
              ) : (
                <ApplicationsList
                  applications={applications}
                  loading={applicationsLoading || reviewMutation.isPending}
                  currentUserId={session?.userId}
                  onApprove={(id) => handleReview(id, ProjectApplicationStatusEnum.enum.APPROVED)}
                  onReject={(id) => handleReview(id, ProjectApplicationStatusEnum.enum.REJECTED)}
                />
              )}
            </div>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title={t('deleteProject.dialogTitle')}
        description={t('deleteProject.dialogDescription')}
        onConfirm={handleDelete}
        confirmText={t('deleteProject.confirmButton')}
        variant="destructive"
      />
    </>
  );
}
