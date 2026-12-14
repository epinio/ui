import { createEpinioClient } from "./client";
import { ApiClusterInfo, ApiReportResponse, ApiSupportBundleRequestParams, ApiReportRequestParams } from "../models/cluster/api-types";    

export function clusterApi(epinioClient: ReturnType<typeof createEpinioClient>) {
    const clusterBasePath = '/api/v1';

    return {
        getInfo: async (): Promise<ApiClusterInfo> => {
            return await epinioClient.get(`${clusterBasePath}/info`);
        },
        getReportNodes: async (params?: ApiReportRequestParams ): Promise<ApiReportResponse | BlobPart> => {
            return await epinioClient.get(`${clusterBasePath}/report/nodes`, { params, responseType: params?.format === 'text' ? 'blob' : undefined, }); 
        },
        getSupportBundle: async (params?: ApiSupportBundleRequestParams): Promise<BlobPart> => {
            return await epinioClient.get(`${clusterBasePath}/support-bundle`, { params, responseType: 'blob' });
        },
    };
}