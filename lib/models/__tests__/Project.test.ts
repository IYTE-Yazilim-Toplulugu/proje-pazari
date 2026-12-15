import {
  CreateProjectRequestSchema,
  CreateProjectResultSchema,
  ProjectFormSchema,
  UpdateProjectRequestSchema,
  createProjectFormSchema,
  MProject,
  MProjectListResponse,
} from '../Project';

describe('MProjectListResponse', () => {
  const projectPage = {
    projects: [
      {
        projectId: 'project-123',
        ownerId: 'owner-123',
        ownerName: 'Ada Lovelace',
        ownerEmail: 'ada@std.iyte.edu.tr',
        projectName: 'Searchable Project',
        description: 'A project returned by search.',
        applicationCount: 7,
        status: 'OPEN',
        requiredSkills: ['TypeScript'],
      },
    ],
    currentPage: 1,
    totalPages: 3,
    totalElements: 25,
  };

  it('parses flat owner fields, applicationCount, and pagination metadata', () => {
    const parsed = MProjectListResponse.parse(projectPage);

    expect(parsed.projects[0]).toMatchObject({
      projectId: 'project-123',
      projectName: 'Searchable Project',
      ownerId: 'owner-123',
      ownerName: 'Ada Lovelace',
      applicationCount: 7,
    });
    expect(parsed).toMatchObject({
      currentPage: 1,
      totalPages: 3,
      totalElements: 25,
    });
  });

  it('rejects the legacy unpaged search array', () => {
    expect(MProjectListResponse.safeParse(projectPage.projects).success).toBe(false);
  });

  it('requires backend pagination metadata', () => {
    const pageWithoutTotalPages: Partial<typeof projectPage> = { ...projectPage };
    delete pageWithoutTotalPages.totalPages;

    expect(MProjectListResponse.safeParse(pageWithoutTotalPages).success).toBe(false);
  });
});

describe('CreateProjectRequestSchema / ProjectFormSchema', () => {
  const valid = {
    projectName: 'New Project',
    description: 'A project description long enough.',
    summary: 'Short summary',
    maxTeamSize: 5,
    requiredSkills: ['TypeScript'],
    category: 'Web Development',
  };

  it('accepts a payload at the backend limits', () => {
    expect(CreateProjectRequestSchema.parse(valid)).toEqual(valid);
    expect(ProjectFormSchema.parse(valid)).toEqual(valid);
  });

  it('accepts a payload with only the required fields', () => {
    const minimal = { projectName: 'abc', description: '1234567890' };
    expect(CreateProjectRequestSchema.parse(minimal)).toEqual(minimal);
  });

  it.each([
    ['projectName too short', { ...valid, projectName: 'ab' }],
    ['projectName too long', { ...valid, projectName: 'a'.repeat(101) }],
    ['description too short', { ...valid, description: '123456789' }],
    ['description too long', { ...valid, description: 'a'.repeat(2001) }],
    ['summary too short', { ...valid, summary: 'ab' }],
    ['summary too long', { ...valid, summary: 'a'.repeat(251) }],
    ['maxTeamSize below 1', { ...valid, maxTeamSize: 0 }],
    ['missing projectName', { description: valid.description }],
    ['missing description', { projectName: valid.projectName }],
  ])('rejects %s', (_name, payload) => {
    expect(CreateProjectRequestSchema.safeParse(payload).success).toBe(false);
  });

  it('strips ownerId instead of forwarding it to the backend', () => {
    const parsed = CreateProjectRequestSchema.parse({ ...valid, ownerId: 'owner-123' });
    expect(parsed).not.toHaveProperty('ownerId');
  });
});

describe('UpdateProjectRequestSchema', () => {
  it('requires only projectName', () => {
    expect(UpdateProjectRequestSchema.parse({ projectName: 'Renamed' })).toEqual({
      projectName: 'Renamed',
    });
  });

  it.each([
    ['projectName too short', { projectName: 'ab' }],
    ['description too short when present', { projectName: 'Renamed', description: 'short' }],
    ['summary too long when present', { projectName: 'Renamed', summary: 'a'.repeat(251) }],
    ['maxTeamSize below 1 when present', { projectName: 'Renamed', maxTeamSize: 0 }],
  ])('rejects %s', (_name, payload) => {
    expect(UpdateProjectRequestSchema.safeParse(payload).success).toBe(false);
  });
});

describe('createProjectFormSchema', () => {
  const t = (key: string) => `translated:${key}`;
  const schema = createProjectFormSchema(t);

  it('produces translated messages for boundary violations', () => {
    const tooShortName = schema.safeParse({
      projectName: 'ab',
      description: 'A project description long enough.',
    });
    expect(tooShortName.success).toBe(false);
    if (!tooShortName.success) {
      expect(tooShortName.error.issues[0].message).toBe('translated:errors.projectNameTooShort');
    }

    const badTeamSize = schema.safeParse({
      projectName: 'New Project',
      description: 'A project description long enough.',
      maxTeamSize: 0,
    });
    expect(badTeamSize.success).toBe(false);
    if (!badTeamSize.success) {
      expect(badTeamSize.error.issues[0].message).toBe('translated:errors.maxTeamSizeTooSmall');
    }
  });

  it('produces a translated required message when projectName is missing', () => {
    const result = schema.safeParse({ description: 'A project description long enough.' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('translated:errors.projectNameRequired');
    }
  });
});

describe('CreateProjectResultSchema', () => {
  it('parses the backend creation result payload', () => {
    expect(CreateProjectResultSchema.parse({
      projectId: 'project-123',
      projectName: 'New Project',
      description: 'A project description long enough.',
      ownerId: 'owner-123',
      maxTeamSize: 5,
      currentTeamSize: 1,
      requiredSkills: ['TypeScript'],
    })).toMatchObject({ projectId: 'project-123', projectName: 'New Project' });
  });
});

// Project identity must survive parsing before cards and detail pages consume it.
describe('canonical project identity', () => {
  it('preserves the detail response name, id, and summary', () => {
    expect(MProject.parse({
      projectId: 'project-123',
      projectName: 'Canonical project',
      summary: 'Persisted summary',
    })).toMatchObject({
      projectId: 'project-123',
      projectName: 'Canonical project',
      summary: 'Persisted summary',
    });
  });
});
