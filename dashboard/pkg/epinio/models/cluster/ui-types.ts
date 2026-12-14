export interface ClusterInfo {
    defaultBuilderImage: string;
    kubeVersion: string;
    oidcEnabled: boolean;
    platform: string;
    version: string;
}

interface AppScaleReport {
    createdAt: string;
    desiredInstances: number;
    lastScaleAt: string;
    lastScaleBy: string;
    lastScaleFrom: number;
    lastScaleTo: number;
    name: string;
    namespace: string;
}

interface ClusterReport {
    createdAt: string;
    id: string;
    kubeVersion: string;
    name: string;
    nodeCount: number;
    nodes: NodeReport[];
    provider: string;
}

interface NodeReport {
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

interface SystemPodReport {
    age: string;
    name: string;
    ready: string;
    restarts: number;
    status: string;
}

export interface ReportResponse {
    applications: AppScaleReport[];
    clusters: ClusterReport[];
    epinioVersion: string;
    generatedAt: string;
    generatedAtHuman: string;
    kubernetesVersion: string;
    platform: string;
    systemPods: SystemPodReport[];
    totalNodeCount: number;
}

export interface SupportBundleRequestParams {
    includeApps: boolean;
    tail: number;
}