'use client';

import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { createProjectFormSchema, type ProjectForm } from '@/lib/models';

/** Form values differ from the API payload only in how skills are entered: as comma-separated text. */
type ProjectFormValues = Omit<ProjectForm, 'requiredSkills'> & {
  requiredSkillsText: string;
};

interface ProjectFormProps {
  initialValues?: {
    projectName?: string | null;
    description?: string | null;
    summary?: string | null;
    maxTeamSize?: number | null;
    requiredSkills?: string[] | null;
    category?: string | null;
  };
  onSubmit: (values: ProjectForm) => void | Promise<void>;
  onCancel?: () => void;
  isSubmitting?: boolean;
  submitLabel: string;
}

export default function ProjectForm({
  initialValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel,
}: ProjectFormProps) {
  const t = useTranslations('projects.form');

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    // The schema validates the API payload shape; `requiredSkillsText` is a
    // form-only field that is converted to `requiredSkills` below.
    resolver: zodResolver(createProjectFormSchema(t)) as unknown as Resolver<ProjectFormValues>,
    defaultValues: {
      projectName: initialValues?.projectName ?? '',
      description: initialValues?.description ?? '',
      summary: initialValues?.summary ?? undefined,
      maxTeamSize: initialValues?.maxTeamSize ?? undefined,
      requiredSkillsText: initialValues?.requiredSkills?.join(', ') ?? '',
      category: initialValues?.category ?? undefined,
    },
  });

  const handleFormSubmit = handleSubmit((data) => {
    const requiredSkills = (getValues('requiredSkillsText') ?? '')
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean);
    void onSubmit({
      ...data,
      requiredSkills: requiredSkills.length > 0 ? requiredSkills : undefined,
    });
  });

  const emptyToUndefined = (value: unknown) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value;

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
      <div className="space-y-1">
        <Label htmlFor="projectName">{t('projectName')}</Label>
        <Input
          id="projectName"
          type="text"
          {...register('projectName')}
          placeholder={t('placeholders.projectName')}
          aria-invalid={!!errors.projectName}
          aria-describedby={errors.projectName ? 'projectName-error' : undefined}
        />
        {errors.projectName && (
          <p id="projectName-error" className="text-sm text-red-600 dark:text-red-400">
            {errors.projectName.message}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="description">{t('description')}</Label>
        <Textarea
          id="description"
          {...register('description')}
          placeholder={t('placeholders.description')}
          aria-invalid={!!errors.description}
          aria-describedby={errors.description ? 'description-error' : undefined}
        />
        {errors.description && (
          <p id="description-error" className="text-sm text-red-600 dark:text-red-400">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="summary">{t('summary')}</Label>
        <Input
          id="summary"
          type="text"
          {...register('summary', { setValueAs: emptyToUndefined })}
          placeholder={t('placeholders.summary')}
          aria-invalid={!!errors.summary}
          aria-describedby={errors.summary ? 'summary-error' : undefined}
        />
        {errors.summary && (
          <p id="summary-error" className="text-sm text-red-600 dark:text-red-400">
            {errors.summary.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="maxTeamSize">{t('maxTeamSize')}</Label>
          <Input
            id="maxTeamSize"
            type="number"
            min={1}
            {...register('maxTeamSize', {
              setValueAs: (value: unknown) =>
                value === '' || value === null || value === undefined ? undefined : Number(value),
            })}
            placeholder={t('placeholders.maxTeamSize')}
            aria-invalid={!!errors.maxTeamSize}
            aria-describedby={errors.maxTeamSize ? 'maxTeamSize-error' : undefined}
          />
          {errors.maxTeamSize && (
            <p id="maxTeamSize-error" className="text-sm text-red-600 dark:text-red-400">
              {errors.maxTeamSize.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="category">{t('category')}</Label>
          <Input
            id="category"
            type="text"
            {...register('category', { setValueAs: emptyToUndefined })}
            placeholder={t('placeholders.category')}
            aria-invalid={!!errors.category}
            aria-describedby={errors.category ? 'category-error' : undefined}
          />
          {errors.category && (
            <p id="category-error" className="text-sm text-red-600 dark:text-red-400">
              {errors.category.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="requiredSkills">{t('requiredSkills')}</Label>
        <Input
          id="requiredSkills"
          type="text"
          {...register('requiredSkillsText')}
          placeholder={t('placeholders.requiredSkills')}
          aria-describedby="requiredSkills-hint"
        />
        <p id="requiredSkills-hint" className="text-sm text-gray-500 dark:text-gray-400">
          {t('requiredSkillsHint')}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('submitting') : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            {t('cancel')}
          </Button>
        )}
      </div>
    </form>
  );
}
