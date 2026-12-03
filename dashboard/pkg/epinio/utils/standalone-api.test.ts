import { isSameOriginEpinioApi, resetSameOriginEpinioApiCache } from './standalone-api';

describe('isSameOriginEpinioApi', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    resetSameOriginEpinioApiCache();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    resetSameOriginEpinioApiCache();
  });

  it('returns true and caches when /api/v1/info looks like Epinio', async() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok:     true,
      status: 200,
      json:   async() => ({ version: 'v1.14.4', oidc_enabled: true }),
    }) as any;

    await expect(isSameOriginEpinioApi()).resolves.toBe(true);
    await expect(isSameOriginEpinioApi()).resolves.toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('returns false and caches on Jetstream 401', async() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok:     false,
      status: 401,
      json:   async() => ({}),
    }) as any;

    await expect(isSameOriginEpinioApi()).resolves.toBe(false);
    await expect(isSameOriginEpinioApi()).resolves.toBe(false);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('does not cache transient non-401 failures', async() => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok:     false,
        status: 503,
        json:   async() => ({}),
      })
      .mockResolvedValueOnce({
        ok:     true,
        status: 200,
        json:   async() => ({ version: 'v1.14.4' }),
      }) as any;

    await expect(isSameOriginEpinioApi()).resolves.toBe(false);
    await expect(isSameOriginEpinioApi()).resolves.toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('does not cache network errors', async() => {
    global.fetch = jest.fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        ok:     true,
        status: 200,
        json:   async() => ({ oidc_enabled: false }),
      }) as any;

    await expect(isSameOriginEpinioApi()).resolves.toBe(false);
    await expect(isSameOriginEpinioApi()).resolves.toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
