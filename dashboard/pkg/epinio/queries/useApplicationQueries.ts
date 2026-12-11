import { useQuery, keepPreviousData } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { applicationsApi } from "../api/applications";
import { epinioQueryClient } from "../api/queryClient";
import { computed, Ref } from "vue";
import { ListResourceRequestParams, ResourceQueryOptions } from "../models/resource/ui-types";
import { toApiListResourceRequestParams } from "../models/resource/mappers";
import { toListAppsResponse, toApp, toAppState } from "../models/application/mappers";

export function useApplications(params: Ref<ListResourceRequestParams>, options: Ref<ResourceQueryOptions>, undeployed?: boolean) {
    return useQuery({
        queryKey: computed(() => ['applications', params?.value, undeployed]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const apps = await applicationsApi(epinioClient).listApps(params ? toApiListResourceRequestParams(params.value) : undefined, undeployed);
            return toListAppsResponse(apps);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true, // disable to ensure age updates in the ui when polling tables
    }, epinioQueryClient);
}

export function useApplication(namespace: string, app: string, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['application', namespace, app]),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const appData = await applicationsApi(epinioClient).getApp(namespace, app);
            return toApp(appData);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 10000 : false,
        structuralSharing: options.value.polling ? false : true,
    }, epinioQueryClient);
}

export function useApplicationState(namespace: Ref<string | undefined>, app: Ref<string | undefined>, options: Ref<ResourceQueryOptions>) {
    return useQuery({
        queryKey: computed(() => ['application-state', namespace, app]),
        queryFn: async () => {
            if (!namespace.value || !app.value) {
                throw new Error('Namespace or app name is not available');
            }
            const epinioClient = createEpinioClient(false);
            const appState = await applicationsApi(epinioClient).state(namespace.value, app.value);
            return toAppState(appState);
        },
        enabled: computed(() => options.value.enabled),
        placeholderData: options.value.isTablePagination ? keepPreviousData : undefined,
        refetchInterval: options.value.polling ? 2000 : false,
        // The deploy pipeline waits on this state; a hidden tab must not
        // freeze it, or the wait sees stale data and reports a failure.
        refetchIntervalInBackground: options.value.polling,
        structuralSharing: options.value.polling ? false : true,
    }, epinioQueryClient);
}