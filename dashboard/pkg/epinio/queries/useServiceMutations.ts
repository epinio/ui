import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { useCluster } from "./useCluster";
import { servicesApi } from "../api/services";
import { epinioQueryClient } from "../api/queryClient";
import { computed } from "vue";
import { ServiceCreateRequest, ServiceBindRequest, ServicePutRequest, ServiceInstance } from "../models/service/ui-types";
import { toApiServiceBindRequest, toApiServiceCreateRequest, toApiServicePutRequest } from "../models/service/mappers";
import { toOperationsResponse } from "../models/application/mappers";

export function useCreateServiceInstance(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, request }: { namespace: string; request: ServiceCreateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await servicesApi(epinioClient).createService(namespace, toApiServiceCreateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['services'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useBindServiceInstance(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, serviceName, request }: { namespace: string; serviceName: string; request: ServiceBindRequest }) => {
            const epinioClient = createEpinioClient(false);
            const response = await servicesApi(epinioClient).bindService(namespace, serviceName, toApiServiceBindRequest(request));
            if ('operations' in response) {
                return toOperationsResponse(response);
            }
            return response;
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['services'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useUnbindServiceInstance(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, serviceName, request }: { namespace: string; serviceName: string; request: ServiceBindRequest }) => {
            const epinioClient = createEpinioClient(false);
            const response = await servicesApi(epinioClient).unbindService(namespace, serviceName, toApiServiceBindRequest(request));
            if ('operations' in response) {
                return toOperationsResponse(response);
            }
            return response;
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['services'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useUpdateServiceInstance(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, serviceName, request }: { namespace: string; serviceName: string; request: ServicePutRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await servicesApi(epinioClient).updateService(namespace, serviceName, toApiServicePutRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['services'] });
            epinioQueryClient.invalidateQueries({ queryKey: ['service'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useDeleteServiceInstance(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, serviceName }: { namespace: string; serviceName: string }) => {
            const epinioClient = createEpinioClient(false);
            const response = await servicesApi(epinioClient).deleteService(namespace, serviceName);
            return toOperationsResponse(response);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['services'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useBulkRemoveServiceInstances(onSuccessCallback?: () => void) {
    return useMutation({
    mutationFn: async ({ items, deleteImage }: { items: ServiceInstance[], deleteImage: boolean }) => {
        const epinioClient = createEpinioClient(false);
        const api = servicesApi(epinioClient);

        // Delete endpoints are grouped by namespace
        const byNamespace = items.reduce<Record<string, string[]>>((acc, item) => {
            const ns = item.meta.namespace;
            acc[ns] ??= [];
            acc[ns].push(item.meta.name);
            return acc;
        }, {});

        await Promise.all(
            Object.entries(byNamespace).map(([namespace, names]) =>
                api.bulkDelete(namespace, names, { unbind: true, deleteImage })
            )
        );
    },

    onMutate: async ({ items }: { items: ServiceInstance[], deleteImage: boolean }) => {
        // Optimistically update the cache to remove the deleted items
        epinioQueryClient.setQueryData(
            ['services'],
            (old: ServiceInstance[] | undefined) =>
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
            queryKey: ['services']
        });
    },

    onSuccess: () => {
        epinioQueryClient.invalidateQueries({
            queryKey: ['services']
        });

        if (onSuccessCallback) {
            onSuccessCallback();
        }
    },
  }, epinioQueryClient);
}