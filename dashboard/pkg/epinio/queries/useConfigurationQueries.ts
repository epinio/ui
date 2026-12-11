import { useQuery, keepPreviousData, queryOptions } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { useCluster } from "./useCluster";
import { configurationsApi } from "../api/configurations";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ListResourceRequestParams, ResourceQueryOptions } from "../models/resource/ui-types";
import { toApiListResourceRequestParams } from "../models/resource/mappers";
import { toListConfigurationsResponse, toConfigurationResponse } from "../models/configuration/mappers";

export function useConfigurations(params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>) {
return useQuery({
        queryKey: computed(() => ['configurations', params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const configurations = await configurationsApi(epinioClient).listConfigurations(params ? toApiListResourceRequestParams(params.value) : undefined);
            return toListConfigurationsResponse(configurations);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

export function useNamespacedConfigurations(namespace: string, params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['namespacedConfigurations', namespace, params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const configurations = await configurationsApi(epinioClient).listNamespacedConfigurations(namespace, params ? toApiListResourceRequestParams(params.value) : undefined);
            return toListConfigurationsResponse(configurations);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

function configurationQueryOptions(
  namespace: string,
  configName: string,
) {
  return queryOptions({
    queryKey: ['configuration', namespace, configName],
    queryFn: async () => {
      const epinioClient = createEpinioClient(false);
      const apiConfiguration = await configurationsApi(epinioClient).getConfiguration(namespace, configName);
      return toConfigurationResponse(apiConfiguration);
    },
    enabled: true,
  });
}

export function useConfiguration(namespace: string, configName: string) {
    return useQuery({
        ...configurationQueryOptions(namespace, configName),
        queryKey: ['configuration', namespace, configName],
        enabled: true,
        refetchInterval: 10000,
        structuralSharing: false, // disable to ensure age updates in the ui
    }, epinioQueryClient);
}

export async function fetchConfiguration(namespace: string, configName: string) {
    const configuration = await epinioQueryClient.fetchQuery(
        configurationQueryOptions(namespace, configName)
    );
    return configuration;
}