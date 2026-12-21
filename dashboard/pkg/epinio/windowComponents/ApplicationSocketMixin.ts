import { ref, computed } from 'vue';

import { App } from '../models/application/ui-types';
import { createEpinioClient } from '../api/client';
import { authApi } from '../api/auth';

export function useApplicationSocketMixin(props: { application: App, endpoint: string, initialInstance: string }) {
  const socket = ref<any>(null);
  const isOpen = ref<boolean>(false);
  const backlog = ref<Array<any>>([]);

  const instanceChoices = computed(() => {
    if (!props.application?.deployment?.replicas) {
      return [];
    }
    return Object.keys(props.application.deployment.replicas);
  });

  // TODO: same-origin only, which is right for standalone. Rancher
  // extension mode still mounts the dock (index.ts -> dock-mount.ts) with these
  // components, and there /wapi isn't routed to Epinio, so logs and shell need
  // the cluster's api url back if extension mode stays supported.
  const getRootSocketUrl = async () => {
    const { token } = await authApi(createEpinioClient()).getAuthToken();
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';

    return {
      url: `${ protocol }://${ window.location.host }${ props.endpoint }`,
      token
    };
  }

  return {
    socket,
    isOpen,
    backlog,
    instanceChoices,
    getRootSocketUrl,
  };
};
