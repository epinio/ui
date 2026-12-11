import { useQuery } from "@tanstack/vue-query";
import { createEpinioClient } from "../api/client";
import { userApi } from "../api/user";
import { epinioQueryClient } from "../api/queryClient";
import { computed } from "vue";
import { toUser } from "../models/user/mappers";

export function useUser() {

    return useQuery({
        queryKey: computed(() => ['user']),
        queryFn: async () => {
            const epinioClient = createEpinioClient(false);
            const apiUser = await userApi(epinioClient).getUser();
            return toUser(apiUser);
        },
        enabled: true,
        staleTime: 0, // ensure permissions reflect current user
        retry: true,
    }, epinioQueryClient);
}