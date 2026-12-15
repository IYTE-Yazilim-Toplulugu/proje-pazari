import { z } from 'zod';

export const FeatureFlagSchema = z.object({
    id: z.string().optional(),
    flagKey: z.string().optional(),
    enabled: z.boolean().optional(),
    description: z.string().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
});

export const ChangeFeaturePayloadSchema = z.object({
    key: z.string(),
    enabled: z.boolean().optional(),
    description: z.string().optional(),
});

// --- Content moderation (FlaggedContentDTO / PagedResponseFlaggedContentDTO) ---

// `contentType` (USER, PROJECT, APPLICATION) and `status` (PENDING, APPROVED,
// REMOVED) are documented as plain strings in the OpenAPI schema (no enum),
// so they stay strings here rather than an invented enum.
export const FlaggedContentSchema = z.object({
    id: z.string().optional(),
    contentType: z.string().optional(),
    contentId: z.string().optional(),
    reason: z.string().optional(),
    reportedBy: z.string().optional(),
    status: z.string().optional(),
    reviewedBy: z.string().optional(),
    reviewNote: z.string().optional(),
    createdAt: z.string().optional(),
    reviewedAt: z.string().optional(),
});

export const PagedFlaggedContentSchema = z.object({
    content: z.array(FlaggedContentSchema).optional(),
    page: z.number().int().optional(),
    size: z.number().int().optional(),
    totalElements: z.number().int().optional(),
    totalPages: z.number().int().optional(),
});

// `action` is a plain string in the schema; the endpoint documents
// APPROVE, REMOVE and BAN_USER as the accepted values.
export const ReviewFlaggedContentRequestSchema = z.object({
    action: z.string().optional(),
    reviewNote: z.string().optional(),
});

// --- Users (UserAdminDTO / PagedResponseUserAdminDTO / UpdateUserRequest) ---

export const AdminUserRoleSchema = z.enum(['USER', 'ADMIN']);

export const UserAdminSchema = z.object({
    userId: z.string().optional(),
    email: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    description: z.string().optional(),
    profilePictureUrl: z.string().optional(),
    linkedinUrl: z.string().optional(),
    githubUrl: z.string().optional(),
    roles: z.array(AdminUserRoleSchema).optional(),
    isActive: z.boolean().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
    projectCount: z.number().int().optional(),
    applicationCount: z.number().int().optional(),
});

export const PagedUserAdminSchema = z.object({
    content: z.array(UserAdminSchema).optional(),
    page: z.number().int().optional(),
    size: z.number().int().optional(),
    totalElements: z.number().int().optional(),
    totalPages: z.number().int().optional(),
});

// There is no separate ban flag: banning/deactivating is `isActive: false`.
export const UpdateUserRequestSchema = z.object({
    role: AdminUserRoleSchema.optional(),
    isActive: z.boolean().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    description: z.string().optional(),
});

// --- Projects (ProjectAdminDTO / PagedResponseProjectAdminDTO) ---

export const ProjectAdminStatusSchema = z.enum([
    'DRAFT',
    'OPEN',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
]);

export const ProjectAdminSchema = z.object({
    projectId: z.string().optional(),
    title: z.string().optional(),
    description: z.string().optional(),
    summary: z.string().optional(),
    status: ProjectAdminStatusSchema.optional(),
    ownerId: z.string().optional(),
    ownerName: z.string().optional(),
    ownerEmail: z.string().optional(),
    maxTeamSize: z.number().int().optional(),
    currentTeamSize: z.number().int().optional(),
    requiredSkills: z.array(z.string()).optional(),
    category: z.string().optional(),
    deadline: z.string().optional(),
    featured: z.boolean().optional(),
    applicationCount: z.number().int().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
});

export const PagedProjectAdminSchema = z.object({
    content: z.array(ProjectAdminSchema).optional(),
    page: z.number().int().optional(),
    size: z.number().int().optional(),
    totalElements: z.number().int().optional(),
    totalPages: z.number().int().optional(),
});

// --- Type Exports ---
export type FeatureFlag = z.infer<typeof FeatureFlagSchema>;
export type ChangeFeaturePayload = z.infer<typeof ChangeFeaturePayloadSchema>;
export type FlaggedContent = z.infer<typeof FlaggedContentSchema>;
export type PagedFlaggedContent = z.infer<typeof PagedFlaggedContentSchema>;
export type ReviewFlaggedContentRequest = z.infer<typeof ReviewFlaggedContentRequestSchema>;
export type AdminUserRole = z.infer<typeof AdminUserRoleSchema>;
export type UserAdmin = z.infer<typeof UserAdminSchema>;
export type PagedUserAdmin = z.infer<typeof PagedUserAdminSchema>;
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;
export type ProjectAdminStatus = z.infer<typeof ProjectAdminStatusSchema>;
export type ProjectAdmin = z.infer<typeof ProjectAdminSchema>;
export type PagedProjectAdmin = z.infer<typeof PagedProjectAdminSchema>;
