import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { namespacesApi } from "../api/namespaces";
import { epinioQueryClient } from "../api/queryClient";
import { CreateNamespaceRequest } from "../models/namespace/ui-types";
import { toApiCreateNamespaceRequest } from "../models/namespace/mappers";

export function useCreateNamespace(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async (request: CreateNamespaceRequest) => {
            const epinioClient = createEpinioClient(false);
            return await namespacesApi(epinioClient).createNamespace(toApiCreateNamespaceRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['namespaces'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useDeleteNamespace(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async (name: string) => {
            const epinioClient = createEpinioClient(false);
            return await namespacesApi(epinioClient).deleteNamespace(name);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['namespaces'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}