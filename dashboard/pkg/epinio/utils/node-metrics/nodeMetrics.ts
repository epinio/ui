export type NodeMetricUsage = {
  cpu?: string
  memory?: string
}

export type NodeMetric = {
  name?: string
  usage?: NodeMetricUsage
}

export type NodeMetricsPayload = {
  available?: boolean
  items?: NodeMetric[]
}

export function shouldRequestNodeMetrics(isSingleProduct: boolean): boolean {
  return !isSingleProduct;
}

export function requestStatus(err: any): number | undefined {
  return err?._status || err?.status || err?.response?.status;
}

export function firstNodeMetrics(payload?: NodeMetricsPayload | null): NodeMetric | undefined {
  return payload?.items?.[0];
}

// 403 means the caller is not allowed to read cluster metrics.
// That denial must not be shown as "metrics-server is missing".
export function nodeMetricsView(payload: NodeMetricsPayload | null | undefined, status?: number): 'available' | 'unavailable' | 'forbidden' {
  if (status === 403) {
    return 'forbidden';
  }

  const firstNode = firstNodeMetrics(payload);

  if (!payload?.available || !firstNode?.usage) {
    return 'unavailable';
  }

  return 'available';
}
