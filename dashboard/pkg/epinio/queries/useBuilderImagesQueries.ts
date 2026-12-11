import { useQuery, keepPreviousData } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { builderImagesApi } from "../api/builderimages";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ListResourceRequestParams, ResourceQueryOptions } from "../models/resource/ui-types";
import { toApiListResourceRequestParams } from "../models/resource/mappers";
import { toListBuilderImagesResponse } from "../models/builderimage/mappers";

export function useBuilderImages(params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['builderimages', params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const builderImages = await builderImagesApi(epinioClient).listBuilderImages(params ? toApiListResourceRequestParams(params.value) : undefined);
            return toListBuilderImagesResponse(builderImages);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}