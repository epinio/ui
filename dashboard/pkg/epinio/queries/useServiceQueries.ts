import { useQuery, keepPreviousData, queryOptions } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { useCluster } from "./useCluster";
import { servicesApi } from "../api/services";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ResourceQueryOptions } from "../models/resource/ui-types";
import { toListServiceInstancesResponse, toServiceInstance, toApiListServiceInstancesRequestParams } from "../models/service/mappers";
import { ListServiceInstancesRequestParams } from "../models/service/ui-types";

export function useServices(params: Ref<ListServiceInstancesRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['services', params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const services = await servicesApi(epinioClient).listServices(params ? toApiListServiceInstancesRequestParams(params.value) : undefined);
            return toListServiceInstancesResponse(services);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

export function useNamespacedServices(namespace: string, params: Ref<ListServiceInstancesRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['namespacedServices', namespace, params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const services = await servicesApi(epinioClient).listNamespacedServices(namespace, params ? toApiListServiceInstancesRequestParams(params.value) : undefined);
            return toListServiceInstancesResponse(services);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

function serviceQueryOptions(
  namespace: string,
  serviceName: string,
) {
  return queryOptions({
    queryKey: ['service', namespace, serviceName],
    queryFn: async () => {
      const epinioClient = createEpinioClient(false);
      const apiService = await servicesApi(epinioClient).getService(namespace, serviceName);
      return toServiceInstance  (apiService);
    },
    enabled: true,
  });
}

export function useService(namespace: string, serviceName: string) {
    return useQuery({
        ...serviceQueryOptions(namespace, serviceName),
        queryKey: ['service', namespace, serviceName],
        enabled: true,
        refetchInterval: 10000,
        structuralSharing: false, // disable to ensure age updates in the ui
    }, epinioQueryClient);
}

export async function fetchService(namespace: string, serviceName: string) {
    const service = await epinioQueryClient.fetchQuery(
        serviceQueryOptions(namespace, serviceName)
    );
    return service;
}