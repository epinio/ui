import { useMutation } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { gitConfigsApi } from "../api/gitconfigs";
import { epinioQueryClient } from "../api/queryClient";
import { GitConfigCreateRequest } from "../models/gitconfig/ui-types";
import { toApiGitConfigCreateRequest } from "../models/gitconfig/mappers";

export function useCreateGitConfig(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ request }: { request: GitConfigCreateRequest }) => {
            const epinioClient = createEpinioClient(false);
            return await gitConfigsApi(epinioClient).createGitConfig(toApiGitConfigCreateRequest(request));
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['gitconfigs'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}   

export function useDeleteGitConfig(onSuccessCallback?: () => void) {
    return useMutation({
        mutationFn: async ({ name }: { name: string }) => {
            const epinioClient = createEpinioClient(false);
            return await gitConfigsApi(epinioClient).deleteGitConfig(name);
        },
        onSuccess: () => {
            epinioQueryClient.invalidateQueries({ queryKey: ['gitconfigs'] });
            if (onSuccessCallback) {
                onSuccessCallback();
            }
        },
    }, epinioQueryClient);
}
