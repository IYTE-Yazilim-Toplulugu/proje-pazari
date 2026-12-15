import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { admin } from '../api';
import { adminModel } from '../models';
import { useToast } from './useToast';
import { useApiError } from './useApiError';

// The key for caching and invalidating our features data
const FEATURES_QUERY_KEY = ['features'];

// Query keys for the admin content/user/project lists. Mutations invalidate
// the base key so every page/filter variant of the list refetches.
export const FLAGGED_CONTENT_QUERY_KEY = ['admin-flagged-content'] as const;
export const ADMIN_USERS_QUERY_KEY = ['admin-users'] as const;
export const ADMIN_PROJECTS_QUERY_KEY = ['admin-projects'] as const;

/**
 * Hook to fetch all feature flags.
 * Handles data fetching, caching, and background refetching.
 */
export const useFeatures = () => {
    return useQuery({
        queryKey: FEATURES_QUERY_KEY,
        queryFn: admin.getFeatures,
    });
};

/**
 * Hook to change a feature flag.
 * Handles the mutation state and invalidates the feature list on success
 * to trigger an automatic refetch.
 */
export const useChangeFeature = () => {
    const queryClient = useQueryClient();
    const t = useTranslations('admin');
    const { error: showError } = useToast();

    return useMutation({
        mutationFn: (payload: adminModel.ChangeFeaturePayload) => admin.changeFeature(payload),
        onSuccess: () => {
            // When this mutation succeeds, the list of features is stale.
            // Invalidate the query to force a refetch and update the UI.
            queryClient.invalidateQueries({ queryKey: FEATURES_QUERY_KEY });
        },
        onError: (error) => {
            console.error('Failed to change feature:', error);
            showError(
                t('featureUpdateErrorTitle'),
                error instanceof Error && error.message
                    ? error.message
                    : t('featureUpdateErrorDescription'),
            );
        },
    });
};

/**
 * Hook to list flagged content for moderation, optionally filtered by
 * status/content type and paginated (zero-based `page`).
 */
export const useFlaggedContent = (params: admin.GetFlaggedContentParams = {}) => {
    return useQuery({
        queryKey: [...FLAGGED_CONTENT_QUERY_KEY, params],
        queryFn: () => admin.getFlaggedContent(params),
    });
};

/**
 * Hook to review a flagged-content report (APPROVE, REMOVE, BAN_USER).
 * Invalidates the flagged-content list on success.
 */
export const useReviewFlaggedContent = () => {
    const queryClient = useQueryClient();
    const { handleError } = useApiError();

    return useMutation({
        mutationFn: ({
            flagId,
            action,
            reviewNote,
        }: { flagId: string } & adminModel.ReviewFlaggedContentRequest) =>
            admin.reviewFlaggedContent(flagId, { action, reviewNote }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: FLAGGED_CONTENT_QUERY_KEY });
        },
        onError: (error) => {
            console.error('Failed to review flagged content:', error);
            handleError(error);
        },
    });
};

/**
 * Hook to list users for the admin panel, optionally searched/filtered
 * and paginated (zero-based `page`).
 */
export const useAdminUsers = (params: admin.ListAdminUsersParams = {}) => {
    return useQuery({
        queryKey: [...ADMIN_USERS_QUERY_KEY, params],
        queryFn: () => admin.getAdminUsers(params),
    });
};

/**
 * Hook to update a user (role, isActive, profile fields). Banning a user
 * is `isActive: false`. Invalidates the admin user list on success.
 */
export const useUpdateAdminUser = () => {
    const queryClient = useQueryClient();
    const { handleError } = useApiError();

    return useMutation({
        mutationFn: ({
            userId,
            ...request
        }: { userId: string } & adminModel.UpdateUserRequest) =>
            admin.updateAdminUser(userId, request),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
        },
        onError: (error) => {
            console.error('Failed to update user:', error);
            handleError(error);
        },
    });
};

/**
 * Hook to revoke all sessions for a user. Session revocation does not
 * change any field of the admin user list, so nothing is invalidated.
 */
export const useInvalidateUserSessions = () => {
    const { handleError } = useApiError();

    return useMutation({
        mutationFn: (userId: string) => admin.invalidateUserSessions(userId),
        onError: (error) => {
            console.error('Failed to invalidate user sessions:', error);
            handleError(error);
        },
    });
};

/**
 * Hook to list projects for the admin panel, optionally filtered and
 * paginated (zero-based `page`).
 */
export const useAdminProjects = (params: admin.ListAdminProjectsParams = {}) => {
    return useQuery({
        queryKey: [...ADMIN_PROJECTS_QUERY_KEY, params],
        queryFn: () => admin.getAdminProjects(params),
    });
};

/**
 * Hook to delete a project. Invalidates the admin project list on success.
 */
export const useDeleteAdminProject = () => {
    const queryClient = useQueryClient();
    const { handleError } = useApiError();

    return useMutation({
        mutationFn: (projectId: string) => admin.deleteAdminProject(projectId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ADMIN_PROJECTS_QUERY_KEY });
        },
        onError: (error) => {
            console.error('Failed to delete project:', error);
            handleError(error);
        },
    });
};
