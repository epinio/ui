import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { configurationsApi } from "../api/configurations";
import { epinioQueryClient } from "../api/queryClient";
import { ConfigurationCreateRequest, ConfigurationBindRequest, ConfigurationPutRequest, ConfigurationResponse } from "../models/configuration/ui-types";
import { toApiConfigurationCreateRequest, toApiConfigurationBindRequest, toApiConfigurationPutRequest } from "../models/configuration/mappers";
import { toOperationsResponse } from "../models/application/mappers";

export function useCreateConfiguration(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, request }: { namespace: string; request: ConfigurationCreateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await configurationsApi(epinioClient).createConfiguration(namespace, toApiConfigurationCreateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['configurations'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useBindConfiguration(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, appName, request }: { namespace: string; appName: string; request: ConfigurationBindRequest }) => {
            const epinioClient = createEpinioClient(false);
            const response = await configurationsApi(epinioClient).bindApplication(namespace, appName, toApiConfigurationBindRequest(request));
            return toOperationsResponse(response);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['configurations'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useUnbindConfiguration(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, appName, configName }: { namespace: string; appName: string; configName: string }) => {
            const epinioClient = createEpinioClient(false);
            const response = await configurationsApi(epinioClient).unbindConfiguration(namespace, appName, configName);
            if ('operations' in response) {
                return toOperationsResponse(response);
            }
            return response;
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['configurations'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useUpdateConfiguration(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, configurationName, request }: { namespace: string; configurationName: string; request: ConfigurationPutRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await configurationsApi(epinioClient).updateConfiguration(namespace, configurationName, toApiConfigurationPutRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['configurations'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useDeleteConfiguration(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ namespace, configurationName }: { namespace: string; configurationName: string }) => {
            const epinioClient = createEpinioClient(false);
            const response = await configurationsApi(epinioClient).deleteConfiguration(namespace, configurationName);
            return toOperationsResponse(response);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['configurations'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useBulkRemoveConfigurations(onSuccessCallback?: () => void) {
    return useMutation({
    mutationFn: async ({ items, deleteImage }: { items: ConfigurationResponse[], deleteImage: boolean }) => {
        const epinioClient = createEpinioClient(false);
        const api = configurationsApi(epinioClient);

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

    onMutate: async ({ items }: { items: ConfigurationResponse[], deleteImage: boolean }) => {
        // Optimistically update the cache to remove the deleted items
        epinioQueryClient.setQueryData(
            ['configurations'],
            (old: ConfigurationResponse[] | undefined) =>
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
            queryKey: ['configurations']
        });
    },

    onSuccess: () => {
        epinioQueryClient.invalidateQueries({
            queryKey: ['configurations']
        });

        if (onSuccessCallback) {
            onSuccessCallback();
        }
    },
  }, epinioQueryClient);
}