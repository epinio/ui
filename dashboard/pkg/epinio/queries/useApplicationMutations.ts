import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { useCluster } from "./useCluster";
import { applicationsApi } from "../api/applications";
import { epinioQueryClient } from "../api/queryClient";
import { computed } from "vue";
import { ApiResourceResponse } from "../models/resource/api-types";
import { AppDeleteRequest, App, AppCreateRequest, AppUpdateRequest, AppDeployRequest, AppOperation, AppStageRequest } from "../models/application/ui-types";
import { toApiAppDeleteRequest, toApiAppCreateRequest, toApiAppUpdateRequest, toAppStoreArchiveResponse, toApiAppStageRequest, toApiAppDeployRequest, toAppOperation } from "../models/application/mappers";

export function useCreateApplication(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, body }: { namespace: string; body: AppCreateRequest }) => {
            const epinioClient = createEpinioClient(false);
            const response = await applicationsApi(epinioClient).createApp(namespace, toApiAppCreateRequest(body));
            return response;
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['applications']})
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useUpdateApplication(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, app, body }: { namespace: string; app: string; body: AppUpdateRequest }): Promise<AppOperation | ApiResourceResponse> => {
            const epinioClient = createEpinioClient(false);
            const response = await applicationsApi(epinioClient).updateApp(namespace, app, toApiAppUpdateRequest(body));
            return 'app' in response ? toAppOperation(response) : response;
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['applications']})
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useStoreApplicationArchive(onSuccessCallback?: (blobUid: string) => void) {
    return useMutation({
        mutationFn: async ({ namespace, app, tarball }: { namespace: string; app: string; tarball: Blob }) => {
            const epinioClient = createEpinioClient(false);
            const data = new FormData();
            data.append('file', tarball);
            const size = tarball.size.toString();
            return toAppStoreArchiveResponse(await applicationsApi(epinioClient).storeArchive(namespace, app, data, size));
        },
        onSuccess: (response) => {
            if (onSuccessCallback) {
                onSuccessCallback(response.blobUid);
            }
        },
    }, epinioQueryClient);
}

export function useBuildApplication(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, app, request }: { namespace: string; app: App; request: AppStageRequest; }) => {
            const epinioClient = createEpinioClient(false);
            const response = await applicationsApi(epinioClient).stage(namespace, app.meta.name, toApiAppStageRequest(request));
            return toAppOperation(response);
        },
        onSuccess: () => {
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useDeployApplication(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, app, request }: { namespace: string; app: App; request: AppDeployRequest; }) => {
            const epinioClient = createEpinioClient(false);
            const response = await applicationsApi(epinioClient).deploy(namespace, app.meta.name, toApiAppDeployRequest(request));
            return toAppOperation(response);
        },
        onSuccess: () => {
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}



export function useDeleteApplication(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, app, body }: { namespace: string; app: string, body: AppDeleteRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await applicationsApi(epinioClient).deleteApp(namespace, app, toApiAppDeleteRequest(body));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['applications'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useBulkRemoveApplications(onSuccessCallback?: () => void) {
    return useMutation({
    mutationFn: async ({ items, settings }: { items: App[], settings: AppDeleteRequest }) => {
        const epinioClient = createEpinioClient(false);
        const api = applicationsApi(epinioClient);

        // Delete endpoints are grouped by namespace
        const byNamespace = items.reduce<Record<string, string[]>>((acc, item) => {
            const ns = item.meta.namespace;
            acc[ns] ??= [];
            acc[ns].push(item.meta.name);
            return acc;
        }, {});

        await Promise.all(
            Object.entries(byNamespace).map(([namespace, names]) =>
                api.bulkDelete(namespace, names, toApiAppDeleteRequest(settings))
            )
        );
    },

    onMutate: async ({ items }: { items: App[], settings: AppDeleteRequest }) => {
        // Optimistically update the cache to remove the deleted items
        epinioQueryClient.setQueryData(
            ['applications'],
            (old: App[] | undefined) =>
            old?.filter(
                existing => !items.some(
                    removed => removed.meta.name === existing.meta.name &&
                    removed.meta.namespace === existing.meta.namespace
                )
            ) ?? []
        );
    },

    onError: () => {
        epinioQueryClient.invalidateQueries({
            queryKey: ['applications']
        });
    },

    onSuccess: () => {
        epinioQueryClient.invalidateQueries({
            queryKey: ['applications']
        });

        if (onSuccessCallback) {
            onSuccessCallback();
        }
    },
  }, epinioQueryClient);
}