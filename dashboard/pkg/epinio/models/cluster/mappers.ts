import { ApiClusterInfo } from "./api-types";
import { ClusterInfo } from "./ui-types";

export function toClusterInfo(apiClusterInfo: ApiClusterInfo): ClusterInfo {
    return {
        defaultBuilderImage: apiClusterInfo.default_builder_image,
        kubeVersion: apiClusterInfo.kube_version,
        oidcEnabled: apiClusterInfo.oidc_enabled,
        platform: apiClusterInfo.platform,
        version: apiClusterInfo.version,
    };
}