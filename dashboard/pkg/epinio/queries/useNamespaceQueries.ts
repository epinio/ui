import { useQuery, keepPreviousData } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { namespacesApi } from "../api/namespaces";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ListResourceRequestParams, ResourceQueryOptions } from "../models/resource/ui-types";
import { toApiListResourceRequestParams } from "../models/resource/mappers";
import { toListNamespacesResponse } from "../models/namespace/mappers";

export function useNamespaces(params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['namespaces', params.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const namespaces = await namespacesApi(epinioClient).listNamespaces(toApiListResourceRequestParams(params.value));
            const namespacesResponse = toListNamespacesResponse(namespaces);
            return namespacesResponse;
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}