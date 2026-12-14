import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { useCluster } from "./useCluster";
import { appChartsApi } from "../api/appcharts";
import { epinioQueryClient } from "../api/queryClient";
import { computed } from "vue";
import { AppChartCreateRequest, AppChartUpdateRequest, AppChartPushRequest } from "../models/appcharts/ui-types";
import { toApiAppChartCreateRequest, toApiAppChartUpdateRequest, toAppChartPushFormData, toAppChartPushResponse } from "../models/appcharts/mappers";

export function useCreateAppChart(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ request }: { request: AppChartCreateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await appChartsApi(epinioClient).createAppChart(toApiAppChartCreateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['appcharts'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function usePushAppChart(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ request }: { request: AppChartPushRequest }) => {
            const epinioClient = createEpinioClient(false);
            const response = await appChartsApi(epinioClient).pushAppChart(toAppChartPushFormData(request));
            return toAppChartPushResponse(response);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['appcharts'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useUpdateAppChart(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ name, request }: { name: string, request: AppChartUpdateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await appChartsApi(epinioClient).updateAppChart(name, toApiAppChartUpdateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['appcharts'] });
            epinioQueryClient.invalidateQueries({ queryKey: ['appchart'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useDeleteAppChart(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ name }: { name: string }) => {
            const epinioClient = createEpinioClient(false);
            return await appChartsApi(epinioClient).deleteAppChart(name);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['appcharts'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}
