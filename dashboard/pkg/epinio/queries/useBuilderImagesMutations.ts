import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { builderImagesApi } from "../api/builderimages";
import { epinioQueryClient } from "../api/queryClient";
import { BuilderImageCreateRequest, BuilderImageUpdateRequest } from "../models/builderimage/ui-types";
import { toApiBuilderImageCreateRequest, toApiBuilderImageUpdateRequest } from "../models/builderimage/mappers";

export function useCreateBuilderImage(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ request }: { request: BuilderImageCreateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await builderImagesApi(epinioClient).createBuilderImage(toApiBuilderImageCreateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['builderimages'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useUpdateBuilderImage(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ name, request }: { name: string, request: BuilderImageUpdateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await builderImagesApi(epinioClient).updateBuilderImage(name, toApiBuilderImageUpdateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['builderimages'] });
            epinioQueryClient.invalidateQueries({ queryKey: ['appchart'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}

export function useDeleteBuilderImage(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ name }: { name: string }) => {
            const epinioClient = createEpinioClient(false);
            return await builderImagesApi(epinioClient).deleteBuilderImage(name);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['builderimages'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}
