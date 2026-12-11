import { createEpinioClient } from "./client";
import { ApiClusterInfo } from "../models/cluster/api-types";    

export function clusterApi(epinioClient: ReturnType<typeof createEpinioClient>) {
    const clusterBasePath = '/api/v1';

    return {
        getInfo: async (): Promise<ApiClusterInfo> => {
            return await epinioClient.get(`${clusterBasePath}/info`);
        },
    };
}