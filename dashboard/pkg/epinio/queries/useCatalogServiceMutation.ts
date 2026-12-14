import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { catalogServicesApi } from "../api/catalogservices";
import { epinioQueryClient } from "../api/queryClient";
import { CatalogServiceCreateRequest, CatalogServiceUpdateRequest } from "../models/catalogservice/ui-types";
import { toApiCatalogServiceCreateRequest, toApiCatalogServiceUpdateRequest } from "../models/catalogservice/mappers";

export function useCreateCatalogService(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ request }: { request: CatalogServiceCreateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await catalogServicesApi(epinioClient).createCatalogService(toApiCatalogServiceCreateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['catalogservices'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useUpdateCatalogService(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ name, request }: { name: string, request: CatalogServiceUpdateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await catalogServicesApi(epinioClient).updateCatalogService(name, toApiCatalogServiceUpdateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['catalogservices'] });
            epinioQueryClient.invalidateQueries({ queryKey: ['catalogservice'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useDeleteCatalogService(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ name }: { name: string }) => {
            const epinioClient = createEpinioClient(false);
            return await catalogServicesApi(epinioClient).deleteCatalogService(name);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['catalogservices'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}
