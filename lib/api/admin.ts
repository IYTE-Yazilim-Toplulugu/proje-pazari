import { z } from 'zod';
import { fetcher, mutator } from './base';
import { adminModel, apiModel } from '../models';

/**
 * [GET] /api/v1/admin/feature-flags
 * Fetches all feature flags.
 */
export const getFeatures = () =>
    fetcher('/api/v1/admin/feature-flags', z.array(adminModel.FeatureFlagSchema));

/**
 * [PUT] /api/v1/admin/feature-flags/{key}
 * Changes the state of a single feature flag.
 */
export const changeFeature = ({ key, enabled, description }: adminModel.ChangeFeaturePayload) =>
    mutator(
        `/api/v1/admin/feature-flags/${key}`,
        'put',
        apiModel.BasicResponseSchema,
        { arg: { enabled, description } }
    );

// --- Content moderation ---

export interface GetFlaggedContentParams {
    page?: number;
    size?: number;
    status?: string;
    contentType?: string;
}

/**
 * [GET] /api/v1/admin/content/flagged?page&size&status&contentType
 * Lists flagged content (PagedResponseFlaggedContentDTO).
 */
export const getFlaggedContent = (params: GetFlaggedContentParams = {}) => {
    const query = new URLSearchParams();
    if (params.page !== undefined) query.append('page', params.page.toString());
    if (params.size !== undefined) query.append('size', params.size.toString());
    if (params.status) query.append('status', params.status);
    if (params.contentType) query.append('contentType', params.contentType);

    const queryString = query.toString();
    return fetcher(
        `/api/v1/admin/content/flagged${queryString ? `?${queryString}` : ''}`,
        adminModel.PagedFlaggedContentSchema
    );
};

/**
 * [POST] /api/v1/admin/content/review/{flagId}
 * Reviews flagged content with a ReviewFlaggedContentRequest.
 */
export const reviewFlaggedContent = (
    flagId: string,
    request: adminModel.ReviewFlaggedContentRequest
) =>
    mutator(
        `/api/v1/admin/content/review/${encodeURIComponent(flagId)}`,
        'post',
        apiModel.BasicResponseSchema,
        { arg: request }
    );

// --- Users ---

export interface ListAdminUsersParams {
    page?: number;
    size?: number;
    role?: adminModel.AdminUserRole;
    isActive?: boolean;
    search?: string;
}

/**
 * [GET] /api/v1/admin/users?page&size&role&isActive&search
 * Lists users (PagedResponseUserAdminDTO).
 */
export const getAdminUsers = (params: ListAdminUsersParams = {}) => {
    const query = new URLSearchParams();
    if (params.page !== undefined) query.append('page', params.page.toString());
    if (params.size !== undefined) query.append('size', params.size.toString());
    if (params.role) query.append('role', params.role);
    if (params.isActive !== undefined) query.append('isActive', params.isActive.toString());
    if (params.search) query.append('search', params.search);

    const queryString = query.toString();
    return fetcher(
        `/api/v1/admin/users${queryString ? `?${queryString}` : ''}`,
        adminModel.PagedUserAdminSchema
    );
};

/**
 * [PUT] /api/v1/admin/users/{userId}
 * Updates a user with an UpdateUserRequest (role, isActive, profile fields).
 * Banning/deactivating a user is `isActive: false` — there is no ban field.
 */
export const updateAdminUser = (
    userId: string,
    request: adminModel.UpdateUserRequest
) =>
    mutator(
        `/api/v1/admin/users/${encodeURIComponent(userId)}`,
        'put',
        apiModel.BasicResponseSchema,
        { arg: request }
    );

/**
 * [DELETE] /api/v1/admin/sessions/{userId}
 * Invalidates (revokes) all sessions for a user.
 */
export const invalidateUserSessions = (userId: string) =>
    mutator(
        `/api/v1/admin/sessions/${encodeURIComponent(userId)}`,
        'delete',
        apiModel.BasicResponseSchema,
        { arg: {} }
    );

// --- Projects ---

export interface ListAdminProjectsParams {
    page?: number;
    size?: number;
    status?: adminModel.ProjectAdminStatus;
    ownerId?: string;
    search?: string;
}

/**
 * [GET] /api/v1/admin/projects?page&size&status&ownerId&search
 * Lists projects (PagedResponseProjectAdminDTO).
 */
export const getAdminProjects = (params: ListAdminProjectsParams = {}) => {
    const query = new URLSearchParams();
    if (params.page !== undefined) query.append('page', params.page.toString());
    if (params.size !== undefined) query.append('size', params.size.toString());
    if (params.status) query.append('status', params.status);
    if (params.ownerId) query.append('ownerId', params.ownerId);
    if (params.search) query.append('search', params.search);

    const queryString = query.toString();
    return fetcher(
        `/api/v1/admin/projects${queryString ? `?${queryString}` : ''}`,
        adminModel.PagedProjectAdminSchema
    );
};

/**
 * [DELETE] /api/v1/admin/projects/{projectId}
 * Deletes a project (with cascade).
 */
export const deleteAdminProject = (projectId: string) =>
    mutator(
        `/api/v1/admin/projects/${encodeURIComponent(projectId)}`,
        'delete',
        apiModel.BasicResponseSchema,
        { arg: {} }
    );
