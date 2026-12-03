jest.mock('../utils/auth', () => ({
  __esModule: true,
  default:    {
    authHeader: jest.fn().mockResolvedValue(undefined),
  },
  EpinioAuthTypes: { AGNOSTIC: 'agnostic', LOCAL: 'local', DEX: 'dex' },
}));

jest.mock('../utils/standalone-api', () => ({
  isSameOriginEpinioApi: jest.fn(),
}));

import { createEpinioClient } from './client';
import { isSameOriginEpinioApi } from '../utils/standalone-api';

describe('createEpinioClient CSRF headers', () => {
  const cluster = {
    id:               'default',
    api:              'https://epinio.example',
    createAuthConfig: () => ({ type: 'agnostic', epinioUrl: 'https://epinio.example' }),
  };

  const originalFetch = global.fetch;

  beforeEach(() => {
    document.cookie = 'EPINIO_CSRF=epinio-csrf';
    document.cookie = 'CSRF=jetstream-csrf';
    (isSameOriginEpinioApi as jest.Mock).mockReset();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    document.cookie.split(';').forEach((c) => {
      const name = c.split('=')[0].trim();

      if (name) {
        document.cookie = `${ name }=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
      }
    });
  });

  it('sends EPINIO_CSRF on same-origin mutating calls', async() => {
    (isSameOriginEpinioApi as jest.Mock).mockResolvedValue(true);
    global.fetch = jest.fn().mockResolvedValue({
      ok:     true,
      status: 200,
      json:   async() => ({}),
    }) as any;

    const client = createEpinioClient(cluster, false);

    await client.post('/api/v1/namespaces', { name: 'workspace' });

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/v1/namespaces',
      expect.objectContaining({
        method:  'POST',
        headers: expect.objectContaining({
          'X-Api-Csrf': 'epinio-csrf=',
        }),
      })
    );
  });

  it('sends Jetstream CSRF on proxy-path mutating calls', async() => {
    (isSameOriginEpinioApi as jest.Mock).mockResolvedValue(false);
    global.fetch = jest.fn().mockResolvedValue({
      ok:     true,
      status: 200,
      json:   async() => ({}),
    }) as any;

    const client = createEpinioClient(cluster, false);

    await client.post('/api/v1/namespaces', { name: 'workspace' });

    expect(global.fetch).toHaveBeenCalledWith(
      '/pp/v1/direct/r/default/api/v1/namespaces',
      expect.objectContaining({
        method:  'POST',
        headers: expect.objectContaining({
          'X-Xsrf-Token': 'jetstream-csrf',
        }),
      })
    );
  });
});
