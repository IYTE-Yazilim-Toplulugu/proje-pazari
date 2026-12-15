/**
 * Contract test: every field a frontend response model reads must exist in the backend's
 * OpenAPI document (lib/api/openapi.json, exported by the backend's OpenApiExportTest).
 * A renamed or removed backend field fails here instead of silently parsing to undefined.
 */
import type { ZodObject, ZodRawShape } from 'zod';

import openapi from '../openapi.json';
import { BasicResponseSchema, RefreshResultSchema } from '../../models/Api';
import {
    FeatureFlagSchema,
    FlaggedContentSchema,
    PagedFlaggedContentSchema,
    PagedProjectAdminSchema,
    PagedUserAdminSchema,
    ProjectAdminSchema,
    ReviewFlaggedContentRequestSchema,
    UpdateUserRequestSchema,
    UserAdminSchema,
} from '../../models/Admin';
import { MApplicationMessage, MApplicationMessagePage } from '../../models/Chat';
import { MApplicationSchema, MProject, MProjectListResponse } from '../../models/Project';
import { MUserSchema } from '../../models/User';

type Schemas = Record<string, { properties?: Record<string, unknown> }>;
const schemas = (openapi as { components: { schemas: Schemas } }).components.schemas;

// [frontend model, backend schema, model, fields the frontend adds itself (not from this response)]
const pairs: Array<[string, string, ZodObject<ZodRawShape>, string[]]> = [
    ['MProject', 'ProjectDetailDto', MProject, []],
    ['MProjectListResponse', 'PagedProjectsResult', MProjectListResponse, []],
    ['MApplicationSchema', 'ApplicationDto', MApplicationSchema, []],
    // role comes from the token (RefreshTokenResult), not from the profile endpoint
    ['MUserSchema', 'UserProfileDTO', MUserSchema, ['role']],
    ['FeatureFlagSchema', 'FeatureFlagDTO', FeatureFlagSchema, []],
    ['FlaggedContentSchema', 'FlaggedContentDTO', FlaggedContentSchema, []],
    ['PagedFlaggedContentSchema', 'PagedResponseFlaggedContentDTO', PagedFlaggedContentSchema, []],
    ['ReviewFlaggedContentRequestSchema', 'ReviewFlaggedContentRequest', ReviewFlaggedContentRequestSchema, []],
    ['UserAdminSchema', 'UserAdminDTO', UserAdminSchema, []],
    ['PagedUserAdminSchema', 'PagedResponseUserAdminDTO', PagedUserAdminSchema, []],
    ['UpdateUserRequestSchema', 'UpdateUserRequest', UpdateUserRequestSchema, []],
    ['ProjectAdminSchema', 'ProjectAdminDTO', ProjectAdminSchema, []],
    ['PagedProjectAdminSchema', 'PagedResponseProjectAdminDTO', PagedProjectAdminSchema, []],
    ['MApplicationMessage', 'ApplicationMessageDto', MApplicationMessage, []],
    ['MApplicationMessagePage', 'PagedResponseApplicationMessageDto', MApplicationMessagePage, []],
    ['RefreshResultSchema', 'RefreshTokenResult', RefreshResultSchema, []],
    // `codes` is never sent by the backend; it is removed together with its use in base.ts (WP3)
    ['BasicResponseSchema', 'ApiResponse', BasicResponseSchema, ['codes']],
];

describe('frontend models match the backend OpenAPI document', () => {
    it.each(pairs)('%s fields exist in %s', (_name, backendSchema, model, frontendOnly) => {
        const backend = schemas[backendSchema];
        expect(backend).toBeDefined();
        const backendFields = Object.keys(backend.properties ?? {});

        const missing = Object.keys(model.shape).filter(
            (field) => !frontendOnly.includes(field) && !backendFields.includes(field),
        );

        expect(missing).toEqual([]);
    });
});
