import { useQuery, keepPreviousData } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { catalogServicesApi } from "../api/catalogservices";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ListResourceRequestParams, ResourceQueryOptions } from "../models/resource/ui-types";
import { toApiListResourceRequestParams } from "../models/resource/mappers";
import { toListCatalogServicesResponse, toCatalogService } from "../models/catalogservice/mappers";

export function useCatalogServices(params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['catalogservices', params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const services = await catalogServicesApi(epinioClient).listCatalogServices(params ? toApiListResourceRequestParams(params.value) : undefined);
            return toListCatalogServicesResponse(services);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

export function useCatalogService(name: Ref<string>) {
    return useQuery({
        queryKey: computed(() => ['catalogservice', name?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const service = await catalogServicesApi(epinioClient).getCatalogService(name.value);
            return toCatalogService(service);
        },
        enabled: computed(() => !!name.value),
    }, epinioQueryClient);
}   