import { reportContent } from '../content';
import { mutator } from '../base';
import { apiModel } from '@/lib/models';

jest.mock('../base', () => ({
  mutator: jest.fn(),
}));

describe('reportContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('POSTs the reason to the project flag endpoint', async () => {
    const response = { code: 0, message: 'Flag created' };
    (mutator as jest.Mock).mockResolvedValue(response);

    const result = await reportContent('PROJECT', 'project-123', 'SPAM');

    expect(mutator).toHaveBeenCalledWith(
      '/api/v1/content/flags/PROJECT/project-123',
      'post',
      apiModel.BasicResponseSchema,
      { arg: { reason: 'SPAM' } },
    );
    expect(result).toBe(response);
  });

  it('POSTs the reason to the user flag endpoint', async () => {
    (mutator as jest.Mock).mockResolvedValue({ code: 0 });

    await reportContent('USER', 'user-456', 'OFFENSIVE');

    expect(mutator).toHaveBeenCalledWith(
      '/api/v1/content/flags/USER/user-456',
      'post',
      apiModel.BasicResponseSchema,
      { arg: { reason: 'OFFENSIVE' } },
    );
  });
});
