import {
    getAdminProjects,
    getAdminUsers,
    getFlaggedContent,
    invalidateUserSessions,
    deleteAdminProject,
    reviewFlaggedContent,
    updateAdminUser,
} from '../admin';
import { fetcher, mutator } from '../base';
import { adminModel, apiModel } from '../../models';

jest.mock('../base', () => ({
    fetcher: jest.fn(),
    mutator: jest.fn(),
}));

describe('Admin API functions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getFlaggedContent', () => {
        it('builds the flagged-content URL from page, size, status and contentType', async () => {
            const response = { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 };
            (fetcher as jest.Mock).mockResolvedValue(response);

            const result = await getFlaggedContent({ page: 0, size: 50, status: 'PENDING', contentType: 'PROJECT' });

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/content/flagged?page=0&size=50&status=PENDING&contentType=PROJECT',
                adminModel.PagedFlaggedContentSchema,
            );
            expect(result).toBe(response);
        });

        it('omits the query string when no params are given', async () => {
            (fetcher as jest.Mock).mockResolvedValue({ content: [] });

            await getFlaggedContent();

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/content/flagged',
                adminModel.PagedFlaggedContentSchema,
            );
        });
    });

    describe('reviewFlaggedContent', () => {
        it('POSTs the review request to the flagged-content review endpoint', async () => {
            const response = { code: 0, message: 'Flagged content reviewed successfully' };
            (mutator as jest.Mock).mockResolvedValue(response);

            const result = await reviewFlaggedContent('flag-123', { action: 'REMOVE', reviewNote: 'Confirmed spam' });

            expect(mutator).toHaveBeenCalledWith(
                '/api/v1/admin/content/review/flag-123',
                'post',
                apiModel.BasicResponseSchema,
                { arg: { action: 'REMOVE', reviewNote: 'Confirmed spam' } },
            );
            expect(result).toBe(response);
        });

        it('URL-encodes the flag id in the path', async () => {
            (mutator as jest.Mock).mockResolvedValue({ code: 0 });

            await reviewFlaggedContent('flag/123', { action: 'APPROVE' });

            expect(mutator).toHaveBeenCalledWith(
                '/api/v1/admin/content/review/flag%2F123',
                'post',
                apiModel.BasicResponseSchema,
                { arg: { action: 'APPROVE' } },
            );
        });
    });

    describe('getAdminUsers', () => {
        it('builds the admin-users URL from page, size and search', async () => {
            const response = { content: [], page: 1, size: 20, totalElements: 0, totalPages: 0 };
            (fetcher as jest.Mock).mockResolvedValue(response);

            const result = await getAdminUsers({ page: 1, size: 20, search: 'john' });

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/users?page=1&size=20&search=john',
                adminModel.PagedUserAdminSchema,
            );
            expect(result).toBe(response);
        });

        it('includes role and an explicit isActive=false filter', async () => {
            (fetcher as jest.Mock).mockResolvedValue({ content: [] });

            await getAdminUsers({ role: 'USER', isActive: false });

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/users?role=USER&isActive=false',
                adminModel.PagedUserAdminSchema,
            );
        });

        it('omits the query string when no params are given', async () => {
            (fetcher as jest.Mock).mockResolvedValue({ content: [] });

            await getAdminUsers();

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/users',
                adminModel.PagedUserAdminSchema,
            );
        });
    });

    describe('updateAdminUser', () => {
        it('PUTs isActive=false (ban/deactivate) to the user endpoint', async () => {
            const response = { code: 0, message: 'User updated successfully' };
            (mutator as jest.Mock).mockResolvedValue(response);

            const result = await updateAdminUser('user-123', { isActive: false });

            expect(mutator).toHaveBeenCalledWith(
                '/api/v1/admin/users/user-123',
                'put',
                apiModel.BasicResponseSchema,
                { arg: { isActive: false } },
            );
            expect(result).toBe(response);
        });

        it('PUTs a role change without sending the user id in the body', async () => {
            (mutator as jest.Mock).mockResolvedValue({ code: 0 });

            await updateAdminUser('user-456', { role: 'ADMIN' });

            expect(mutator).toHaveBeenCalledWith(
                '/api/v1/admin/users/user-456',
                'put',
                apiModel.BasicResponseSchema,
                { arg: { role: 'ADMIN' } },
            );
        });
    });

    describe('invalidateUserSessions', () => {
        it('DELETEs the sessions endpoint for the user', async () => {
            const response = { code: 0, message: 'User sessions invalidated successfully' };
            (mutator as jest.Mock).mockResolvedValue(response);

            const result = await invalidateUserSessions('user-789');

            expect(mutator).toHaveBeenCalledWith(
                '/api/v1/admin/sessions/user-789',
                'delete',
                apiModel.BasicResponseSchema,
                { arg: {} },
            );
            expect(result).toBe(response);
        });
    });

    describe('getAdminProjects', () => {
        it('builds the admin-projects URL from page and size', async () => {
            const response = { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 };
            (fetcher as jest.Mock).mockResolvedValue(response);

            const result = await getAdminProjects({ page: 0, size: 50 });

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/projects?page=0&size=50',
                adminModel.PagedProjectAdminSchema,
            );
            expect(result).toBe(response);
        });

        it('includes status, ownerId and search filters when given', async () => {
            (fetcher as jest.Mock).mockResolvedValue({ content: [] });

            await getAdminProjects({ status: 'OPEN', ownerId: 'owner-1', search: 'chatbot' });

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/projects?status=OPEN&ownerId=owner-1&search=chatbot',
                adminModel.PagedProjectAdminSchema,
            );
        });

        it('omits the query string when no params are given', async () => {
            (fetcher as jest.Mock).mockResolvedValue({ content: [] });

            await getAdminProjects();

            expect(fetcher).toHaveBeenCalledWith(
                '/api/v1/admin/projects',
                adminModel.PagedProjectAdminSchema,
            );
        });
    });

    describe('deleteAdminProject', () => {
        it('DELETEs the admin project endpoint', async () => {
            const response = { code: 0, message: 'Project deleted successfully' };
            (mutator as jest.Mock).mockResolvedValue(response);

            const result = await deleteAdminProject('project-123');

            expect(mutator).toHaveBeenCalledWith(
                '/api/v1/admin/projects/project-123',
                'delete',
                apiModel.BasicResponseSchema,
                { arg: {} },
            );
            expect(result).toBe(response);
        });
    });
});
