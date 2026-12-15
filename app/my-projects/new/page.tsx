'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import ProjectForm from '@/components/projects/ProjectForm';
import { useSession } from '@/lib/hooks/authHooks';
import { useCreateProject } from '@/lib/hooks/projectHooks';
import { useApiError } from '@/lib/hooks/useApiError';
import { useToast } from '@/lib/hooks/useToast';
import type { ProjectForm as ProjectFormValues } from '@/lib/models';

export default function NewProjectPage() {
  const t = useTranslations('projects');
  const router = useRouter();
  const { success } = useToast();
  const { handleError } = useApiError();
  const { data: session, isLoading: isSessionLoading } = useSession();
  const createMutation = useCreateProject();

  useEffect(() => {
    if (!isSessionLoading && !session?.isAuthenticated) {
      router.push('/login');
    }
  }, [isSessionLoading, session, router]);

  if (!isSessionLoading && !session?.isAuthenticated) {
    return null;
  }

  const handleSubmit = async (values: ProjectFormValues) => {
    try {
      const result = await createMutation.mutateAsync(values);
      success(t('createdTitle'), t('createdDescription'));
      const projectId = result.data?.projectId;
      router.push(projectId ? `/my-projects/${projectId}` : '/my-projects');
    } catch (mutationError) {
      handleError(mutationError);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-8 text-3xl font-bold text-gray-900 dark:text-white">
          {t('form.createTitle')}
        </h1>
        <div className="rounded-lg bg-white p-8 shadow-md dark:bg-gray-800">
          <ProjectForm
            onSubmit={handleSubmit}
            onCancel={() => router.push('/my-projects')}
            isSubmitting={createMutation.isPending}
            submitLabel={t('form.createSubmit')}
          />
        </div>
      </div>
    </div>
  );
}
