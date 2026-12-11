import { useQuery } from '@tanstack/vue-query';
import type { EpinioClusterContext } from '../api/client';
import { EpinioAuthTypes, EpinioAuthLocalConfig } from '../utils/auth';
import { dashboardUrl } from '../utils/embedded-helpers';
import { isSameOriginEpinioApi } from '../utils/standalone-api';
import { EPINIO_MGMT_STORE, EPINIO_TYPES } from '../types';
import { epinioQueryClient } from '../api/queryClient';

const EPINIO_STANDALONE_CLUSTER_NAME = 'default';

function urlFromEndpoint(endpoint: string | Record<string, any>): string {
  if (typeof endpoint === 'string') {
    return endpoint;
  }

  const { Scheme, Host, Path } = endpoint;

  return `${ Scheme }://${ Host }${ Path || '' }`;
}

export async function fetchStandaloneCluster(): Promise<EpinioClusterContext> {
  console.log('fetching standalone cluster');
  // Production ingress: UI + /api share the host.
  // const isSameOrigin = await isSameOriginEpinioApi();
  // console.log('isSameOriginEpinioApi', isSameOrigin);
  // if (isSameOrigin) {
  const api = window.location.origin;

  return {
    id:  EPINIO_STANDALONE_CLUSTER_NAME,
    api,
    createAuthConfig: (type: EpinioAuthTypes) => ({
      type,
      epinioUrl: api,
      dexConfig: {
        dashboardUrl: dashboardUrl(),
        dexUrl:       api.replace('epinio.', 'auth.'),
      },
    }),
  };
  // }

  // Local Jetstream: resolve real Epinio API from registered endpoint.
  // const res = await fetch('/pp/v1/endpoints', { credentials: 'include' });
  // console.log(res);
  // const endpoints = await res.json();
  // console.log(endpoints);
  // const cnsi = endpoints.find((e: any) => e.name === EPINIO_STANDALONE_CLUSTER_NAME);

  // if (!cnsi?.api_endpoint) {
  //   throw new Error('Could not resolve standalone Epinio API endpoint');
  // }

  // const api = urlFromEndpoint(cnsi.api_endpoint);

  // return {
  //   id:  cnsi.guid,
  //   api,
  //   createAuthConfig: (type: EpinioAuthTypes, localConfig?: EpinioAuthLocalConfig) => ({
  //     type,
  //     epinioUrl: api,
  //     dexConfig: {
  //       dashboardUrl: dashboardUrl(),
  //       dexUrl:       cnsi.authorization_endpoint,
  //     },
  //     localConfig
  //   }),
  // };
}

function fetchExtensionCluster(store: any): EpinioClusterContext {
  const currentClusterId = store.getters['clusterId'];
  const currentCluster = store.getters[`${ EPINIO_MGMT_STORE }/byId`](
    EPINIO_TYPES.CLUSTER,
    currentClusterId,
  );

  return currentCluster;
}

export function useCluster(store: any) {
  const isSingleProduct = !!store.getters['isSingleProduct'];

  return useQuery({
    queryKey:  ['epinio', `${ isSingleProduct ? 'standalone' : 'extension' }-cluster`],
    queryFn:   isSingleProduct ? fetchStandaloneCluster : () => fetchExtensionCluster(store),
    staleTime: Infinity,
  }, epinioQueryClient);
}

export function useStandaloneCluster() {
  return useQuery({
    queryKey: ['epinio', 'standalone-cluster'],
    queryFn: fetchStandaloneCluster,
    staleTime: Infinity, // this doesn't change during a session
  }, epinioQueryClient);
}
