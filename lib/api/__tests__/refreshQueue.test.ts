import { z } from 'zod';
import Cookies from 'js-cookie';
import { fetcher } from '../base';
import { refreshSessionAction } from '../../auth/refresh';

jest.mock('../../auth/refresh', () => ({ refreshSessionAction: jest.fn() }));
jest.mock('js-cookie', () => ({ get: jest.fn(), set: jest.fn(), remove: jest.fn() }));

it.each([
  ['a refused refresh', null],
  ['an unreachable server action', new Error('network')],
])('rejects both the refreshing and queued requests after %s', async (_label, outcome) => {
  jest.useFakeTimers();
  const originalFetch = global.fetch;
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    jest.mocked(Cookies.get).mockReturnValue('old-token' as never);
    global.fetch = jest.fn().mockResolvedValue({ status: 401 });
    let finishRefresh!: (value: unknown) => void;
    const pending = new Promise((resolve) => { finishRefresh = resolve; });
    pending.catch(() => {});
    jest.mocked(refreshSessionAction).mockReturnValue(pending as ReturnType<typeof refreshSessionAction>);
    const first = fetcher('/private', z.object({}));
    // Let the first 401 start refresh, then let the second 401 join the queue.
    await Promise.resolve();
    await Promise.resolve();
    const second = fetcher('/private', z.object({}));
    await Promise.resolve();
    await Promise.resolve();
    const settled = Promise.allSettled([first, second]);
    finishRefresh(outcome instanceof Error ? Promise.reject(outcome) : outcome);
    expect((await settled).map((result) => result.status)).toEqual(['rejected', 'rejected']);
    expect(Cookies.remove).toHaveBeenCalledWith('authToken', { path: '/' });
  } finally {
    global.fetch = originalFetch;
    log.mockRestore();
    error.mockRestore();
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.clearAllMocks();
  }
});
