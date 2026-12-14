import { ApiClusterInfo, ApiReportResponse, ApiSupportBundleRequestParams } from "./api-types";
import { ClusterInfo, ReportResponse, SupportBundleRequestParams } from "./ui-types";

export function toClusterInfo(apiClusterInfo: ApiClusterInfo): ClusterInfo {
    return {
        defaultBuilderImage: apiClusterInfo.default_builder_image,
        kubeVersion: apiClusterInfo.kube_version,
        oidcEnabled: apiClusterInfo.oidc_enabled,
        platform: apiClusterInfo.platform,
        version: apiClusterInfo.version,
    };
}

export function toReportResponse(apiReportResponse: ApiReportResponse) : ReportResponse {
    return apiReportResponse;
}

export function toApiSupportBundleRequestParams(supportBundleRequestParams: SupportBundleRequestParams): ApiSupportBundleRequestParams {
    return {
        include_apps: supportBundleRequestParams.includeApps,
        tail: supportBundleRequestParams.tail
    }
}