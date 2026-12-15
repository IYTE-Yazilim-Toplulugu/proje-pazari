import { z } from 'zod';

export const ProjectStatusEnum = z.enum([
  'DRAFT',
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]);

export type ProjectStatus = z.infer<typeof ProjectStatusEnum>;

export const MProject = z.object({
  projectId: z.string().nullish(),
  ownerId: z.string().nullish(),
  ownerName: z.string().nullish(),
  ownerEmail: z.string().nullish(),
  projectName: z.string().nullish(),
  description: z.string().nullish(),
  summary: z.string().nullish(),
  applicationCount: z.number().nullish(),
  status: ProjectStatusEnum.optional(),
  maxTeamSize: z.number().nullish(),
  requiredSkills: z.array(z.string()).optional(),
  category: z.string().nullish(),
  deadline: z.string().nullish(),
  createdAt: z.string().nullish(),
});

export type Project = z.infer<typeof MProject>;

/**
 * Request body for POST /api/v1/projects (mirrors backend CreateProjectCommand).
 * `ownerId` is intentionally absent — the backend resolves it from the
 * authenticated caller, so clients must never send it.
 */
export const CreateProjectRequestSchema = z.object({
  projectName: z.string().min(3).max(100),
  description: z.string().min(10).max(2000),
  summary: z.string().min(3).max(250).optional(),
  maxTeamSize: z.number().int().min(1).optional(),
  requiredSkills: z.array(z.string()).optional(),
  category: z.string().optional(),
});

export type CreateProjectRequest = z.infer<typeof CreateProjectRequestSchema>;

/**
 * Request body for PUT /api/v1/projects/{projectId} (mirrors backend
 * UpdateProjectCommand): only `projectName` is required; every other field
 * stays optional but must respect the backend limits when present.
 */
export const UpdateProjectRequestSchema = z.object({
  projectName: z.string().min(3).max(100),
  description: z.string().min(10).max(2000).optional(),
  summary: z.string().min(3).max(250).optional(),
  maxTeamSize: z.number().int().min(1).optional(),
  requiredSkills: z.array(z.string()).optional(),
  category: z.string().optional(),
});

export type UpdateProjectRequest = z.infer<typeof UpdateProjectRequestSchema>;

/**
 * Mirrors backend CreateProjectCommandResult — the `data` payload returned
 * when a project is created.
 */
export const CreateProjectResultSchema = z.object({
  projectId: z.string().nullish(),
  projectName: z.string().nullish(),
  description: z.string().nullish(),
  summary: z.string().nullish(),
  ownerId: z.string().nullish(),
  maxTeamSize: z.number().nullish(),
  currentTeamSize: z.number().nullish(),
  requiredSkills: z.array(z.string()).optional(),
  category: z.string().nullish(),
  deadline: z.string().nullish(),
});

export type CreateProjectResult = z.infer<typeof CreateProjectResultSchema>;

/**
 * This schema is for form validation ONLY, not for the API call.
 * Use createProjectFormSchema(t) for translated error messages.
 */
export const ProjectFormSchema = CreateProjectRequestSchema;

export type ProjectForm = z.infer<typeof ProjectFormSchema>;

/**
 * Factory function that creates a ProjectFormSchema with translated error
 * messages, mirroring createRegisterFormSchema in ./Auth.
 * @param t - Translation function from useTranslations('projects.form')
 */
export const createProjectFormSchema = (t: (key: string) => string) =>
  z.object({
    projectName: z
      .string({ error: t('errors.projectNameRequired') })
      .min(3, { error: t('errors.projectNameTooShort') })
      .max(100, { error: t('errors.projectNameTooLong') }),
    description: z
      .string({ error: t('errors.descriptionRequired') })
      .min(10, { error: t('errors.descriptionTooShort') })
      .max(2000, { error: t('errors.descriptionTooLong') }),
    summary: z
      .string()
      .min(3, { error: t('errors.summaryTooShort') })
      .max(250, { error: t('errors.summaryTooLong') })
      .optional(),
    maxTeamSize: z
      .number({ error: t('errors.maxTeamSizeInvalid') })
      .int({ error: t('errors.maxTeamSizeInvalid') })
      .min(1, { error: t('errors.maxTeamSizeTooSmall') })
      .optional(),
    requiredSkills: z.array(z.string()).optional(),
    category: z.string().optional(),
  });

export const ProjectApplicationStatusEnum = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'WITHDRAWN',
]);

export type ProjectApplicationStatus = z.infer<typeof ProjectApplicationStatusEnum>;

/** Mirrors backend PagedProjectsResult */
export const MProjectListResponse = z.object({
  projects: z.array(MProject),
  currentPage: z.number(),
  totalPages: z.number(),
  totalElements: z.number(),
});

export type ProjectListResponse = z.infer<typeof MProjectListResponse>;

/** Mirrors backend ApplicationDto. applicantEmail is optional — backend does not return it. */
export const MApplicationSchema = z.object({
  applicationId: z.string(),
  projectId: z.string().optional(),
  projectTitle: z.string().optional(),
  applicantId: z.string().optional(),
  applicantName: z.string().optional(),
  applicantEmail: z.string().optional(),
  status: ProjectApplicationStatusEnum.optional(),
  createdAt: z.string().optional(),
});

export type Application = z.infer<typeof MApplicationSchema>;
export type ProjectApplication = Application;
