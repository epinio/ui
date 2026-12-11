import { useQuery, keepPreviousData } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { appChartsApi } from "../api/appcharts";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ListResourceRequestParams, ResourceQueryOptions } from "../models/resource/ui-types";
import { toApiListResourceRequestParams } from "../models/resource/mappers";
import { toListAppChartsResponse, toAppChart } from "../models/appcharts/mappers";

export function useAppCharts(params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['appcharts', params?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const charts = await appChartsApi(epinioClient).listAppCharts(params ? toApiListResourceRequestParams(params.value) : undefined);
            return toListAppChartsResponse(charts);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

export function useAppChart(name: Ref<string>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['appchart', name?.value]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const chart = await appChartsApi(epinioClient).getAppChart(name.value);
            return toAppChart(chart);
        },
        enabled: computed(() => !!name.value && options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true,
    }, epinioQueryClient);
}