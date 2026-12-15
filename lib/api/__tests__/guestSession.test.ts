import { z } from 'zod';
import Cookies from 'js-cookie';
import { fetcher } from '../base';
import { refreshSessionAction } from '../../auth/refresh';

jest.mock('../../auth/refresh', () => ({ refreshSessionAction: jest.fn() }));
jest.mock('js-cookie', () => ({ get: jest.fn(), set: jest.fn(), remove: jest.fn() }));

const publicPaths = ['/verify-email', '/reset-password', '/forgot-password', '/terms', '/privacy'];
const unauthorized = { status: 401, ok: false, json: async () => ({ code: 5, message: 'Not authenticated' }) };

describe('guest and expired session handling', () => {
  let dispatch: jest.SpyInstance;
  let timeout: jest.SpyInstance;
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    dispatch = jest.spyOn(window, 'dispatchEvent');
    timeout = jest.spyOn(global, 'setTimeout');
    global.fetch = jest.fn().mockResolvedValue(unauthorized);
    jest.mocked(Cookies.get).mockReturnValue(undefined as never);
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
    window.history.replaceState({}, '', '/');
  });

  it.each([...publicPaths, '/my-projects', '/applications', '/admin'])('does not expire or redirect a tokenless guest on %s', async path => {
    window.history.replaceState({}, '', path);
    await expect(fetcher('/api/v1/users/me', z.object({}))).rejects.toThrow('Not authenticated');
    expect(refreshSessionAction).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:session-expired' }));
    expect(timeout).not.toHaveBeenCalled();
  });

  it.each(publicPaths)('clears a failed refresh without redirecting away from %s', async path => {
    window.history.replaceState({}, '', path);
    jest.mocked(Cookies.get).mockReturnValue('expired' as never);
    jest.mocked(refreshSessionAction).mockResolvedValue(null);
    await expect(fetcher('/api/v1/users/me', z.object({}))).rejects.toThrow('Session expired');
    expect(Cookies.remove).toHaveBeenCalledWith('authToken', { path: '/' });
    // The httpOnly refresh cookie is cleared by the server action, never from JavaScript.
    expect(Cookies.remove).not.toHaveBeenCalledWith('refreshToken', expect.anything());
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:session-expired' }));
    expect(timeout).not.toHaveBeenCalled();
  });

  it('expires a session the server cannot refresh on a protected page and schedules the real login route', async () => {
    window.history.replaceState({}, '', '/my-projects');
    jest.mocked(Cookies.get).mockImplementation(((key: string) => key === 'authToken' ? 'stale' : undefined) as typeof Cookies.get);
    jest.mocked(refreshSessionAction).mockResolvedValue(null);
    await expect(fetcher('/api/v1/users/me', z.object({}))).rejects.toThrow('Session expired');
    expect(Cookies.remove).toHaveBeenCalledWith('authToken', { path: '/' });
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:session-expired' }));
    expect(timeout).toHaveBeenCalledWith(expect.any(Function), 1500);
  });

  it('retries the request with the token returned by the server-side refresh', async () => {
    window.history.replaceState({}, '', '/my-projects');
    jest.mocked(Cookies.get).mockReturnValue('stale' as never);
    jest.mocked(refreshSessionAction).mockResolvedValue({ accessToken: 'fresh' });
    global.fetch = jest.fn()
      .mockResolvedValueOnce(unauthorized)
      .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ code: 0, data: {} }) });
    await expect(fetcher('/api/v1/users/me', z.object({}))).resolves.toBeDefined();
    const retryHeaders = new Headers((global.fetch as jest.Mock).mock.calls[1][1].headers);
    expect(retryHeaders.get('Authorization')).toBe('Bearer fresh');
    expect(Cookies.set).not.toHaveBeenCalled();
  });
});
