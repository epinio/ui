import { useQuery, keepPreviousData } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { gitConfigsApi } from "../api/gitconfigs";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ListResourceRequestParams, ResourceQueryOptions } from "../models/resource/ui-types";
import { toApiListResourceRequestParams } from "../models/resource/mappers";
import { toListGitConfigsResponse, toGitConfig } from "../models/gitconfig/mappers";

export function useGitConfigs(params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['gitconfigs', params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const charts = await gitConfigsApi(epinioClient).listGitConfigs(params ? toApiListResourceRequestParams(params.value) : undefined);
            return toListGitConfigsResponse(charts);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

export function useGitConfig(name: string, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['gitconfig', name]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const config = await gitConfigsApi(epinioClient).getGitConfig(name);
            return toGitConfig(config);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true,
    }, epinioQueryClient);
}