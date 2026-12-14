export interface ApiClusterInfo {
    default_builder_image: string;
    kube_version: string;
    oidc_enabled: boolean;
    platform: string;
    version: string;
}

interface ApiAppScaleReport {
    createdAt: string;
    desiredInstances: number;
    lastScaleAt: string;
    lastScaleBy: string;
    lastScaleFrom: number;
    lastScaleTo: number;
    name: string;
    namespace: string;
}

interface ApiClusterReport {
    createdAt: string;
    id: string;
    kubeVersion: string;
    name: string;
    nodeCount: number;
    nodes: ApiNodeReport[];
    provider: string;
}

interface ApiNodeReport {
    address: string;
    containerRuntimeVersion: string;
    controlPlane: true;
    cpu: string;
    createdAt: string;
    etcd: true;
    id: string;
    os: string;
    ram: string;
    vCPU: string;
    worker: true;
}

interface ApiSystemPodReport {
    age: string;
    name: string;
    ready: string;
    restarts: number;
    status: string;
}

export interface ApiReportResponse {
    applications: ApiAppScaleReport[];
    clusters: ApiClusterReport[];
    epinioVersion: string;
    generatedAt: string;
    generatedAtHuman: string;
    kubernetesVersion: string;
    platform: string;
    systemPods: ApiSystemPodReport[];
    totalNodeCount: number;
}

export interface ApiReportRequestParams {
    format: string;
}

export interface ApiSupportBundleRequestParams {
    include_apps: boolean;
    tail: number;
}