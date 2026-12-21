import { MANAGEMENT } from '@shell/config/types';

const OIDC_FEATURE = 'oidc-provider';
const OIDC_CLIENT_TYPE = 'management.cattle.io.oidcclient';
const OIDC_SECRET_NAMESPACE = 'cattle-oidc-client-secrets';
const TOKEN_EXPIRATION_SECONDS = 600;
const REFRESH_TOKEN_EXPIRATION_SECONDS = 3600;

export interface RancherOIDCClient {
  clientID: string;
  clientSecret: string;
  rancherURL: string;
}

function trimSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export function dexCallbackURL(domain: string): string {
  const host = domain.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');

  return `https://auth.${ host }/callback`;
}

function clientName(domain: string): string {
  const slug = domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const name = `epinio-${ slug || 'dex' }`;

  return name.slice(0, 63).replace(/-+$/, '');
}

function decodeSecretValue(value: string): string {
  try {
    return atob(value);
  } catch {
    return value;
  }
}

export async function getRancherServerURL(store: any): Promise<string> {
  try {
    const setting = await store.dispatch('management/find', {
      type: MANAGEMENT.SETTING,
      id:   'server-url',
    });
    const value = trimSlash(String(setting?.value || '').trim());

    if (value) {
      return value;
    }
  } catch {
    // Fall back to the page origin when the setting is unavailable.
  }

  return trimSlash(window.location.origin);
}

export async function isRancherOIDCEnabled(store: any): Promise<boolean> {
  const feature = await store.dispatch('management/request', {
    url: `/v1/management.cattle.io.feature/${ OIDC_FEATURE }`,
  });
  const value = feature?.spec?.value;

  if (typeof value === 'boolean') {
    return value;
  }

  return feature?.status?.default === true;
}

async function readClientSecret(store: any, clientID: string): Promise<string> {
  const url = `/k8s/clusters/local/api/v1/namespaces/${ OIDC_SECRET_NAMESPACE }/secrets/${ clientID }`;

  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      const secret = await store.dispatch('cluster/request', { url }, { root: true });
      const encoded = secret?.data?.['client-secret-1'];

      if (encoded) {
        return decodeSecretValue(encoded);
      }
    } catch {
      // The secret is created just after the client.
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error('Rancher created the OIDC app, but its client secret was not available.');
}

async function getOIDCClient(store: any, name: string): Promise<any | null> {
  try {
    return await store.dispatch('management/request', {
      url: `/v1/${ OIDC_CLIENT_TYPE }/${ name }`,
    });
  } catch (err: any) {
    const status = err?._status || err?.response?.status || err?.status;

    if (status === 404) {
      return null;
    }

    throw err;
  }
}

export async function ensureRancherOIDCClient(store: any, domain: string): Promise<RancherOIDCClient> {
  const issuerBase = await getRancherServerURL(store);
  const callbackURL = dexCallbackURL(domain);
  const name = clientName(domain);
  let client = await getOIDCClient(store, name);

  if (!client) {
    client = await store.dispatch('management/request', {
      url:    `/v1/${ OIDC_CLIENT_TYPE }`,
      method: 'post',
      headers: { 'content-type': 'application/json' },
      data:   {
        type:     OIDC_CLIENT_TYPE,
        metadata: { name },
        spec:     {
          description:                    'Epinio Dex',
          redirectURIs:                   [callbackURL],
          tokenExpirationSeconds:         TOKEN_EXPIRATION_SECONDS,
          refreshTokenExpirationSeconds:  REFRESH_TOKEN_EXPIRATION_SECONDS,
        },
      },
    });
  } else {
    const redirects: string[] = client?.spec?.redirectURIs || client?.redirectURIs || [];

    if (!redirects.includes(callbackURL)) {
      client = await store.dispatch('management/request', {
        url:    `/v1/${ OIDC_CLIENT_TYPE }/${ name }`,
        method: 'put',
        headers: { 'content-type': 'application/json' },
        data:   {
          ...client,
          spec: {
            ...(client.spec || {}),
            redirectURIs: [...redirects, callbackURL],
          },
        },
      });
    }
  }

  const clientID = client?.status?.clientID || client?.clientID;

  if (!clientID) {
    const refreshed = await getOIDCClient(store, name);
    const refreshedID = refreshed?.status?.clientID || refreshed?.clientID;

    if (!refreshedID) {
      throw new Error('Rancher did not return a client ID for the OIDC app.');
    }

    return {
      clientID:     refreshedID,
      clientSecret: await readClientSecret(store, refreshedID),
      rancherURL:   issuerBase,
    };
  }

  return {
    clientID,
    clientSecret: await readClientSecret(store, clientID),
    rancherURL:   issuerBase,
  };
}
