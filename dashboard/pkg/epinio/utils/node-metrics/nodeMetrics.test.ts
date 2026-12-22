import {
  firstNodeMetrics,
  nodeMetricsView,
  requestStatus,
  shouldRequestNodeMetrics,
} from './nodeMetrics';

describe('node metrics dashboard decisions', () => {
  it('does not request node metrics in standalone mode', () => {
    expect(shouldRequestNodeMetrics(true)).toBe(false);
    expect(shouldRequestNodeMetrics(false)).toBe(true);
  });

  it('uses only the first node', () => {
    const first = firstNodeMetrics({
      available: true,
      items: [
        { name: 'node-b', usage: { cpu: '250m', memory: '128Mi' } },
        { name: 'node-a', usage: { cpu: '100m', memory: '64Mi' } },
      ],
    });

    expect(first?.name).toBe('node-b');
    expect(first?.usage?.cpu).toBe('250m');
  });

  it('shows metrics when the first node has usage', () => {
    expect(nodeMetricsView({
      available: true,
      items: [{ name: 'node-b', usage: { cpu: '250m', memory: '128Mi' } }],
    })).toBe('available');
  });

  it('shows the unavailable warning when metrics are missing', () => {
    expect(nodeMetricsView({ available: false, items: [] })).toBe('unavailable');
    expect(nodeMetricsView({ available: true, items: [] })).toBe('unavailable');
    expect(nodeMetricsView({ available: true, items: [{ name: 'node-b' }] })).toBe('unavailable');
  });

  it('hides both banners when the API returns 403', () => {
    expect(nodeMetricsView(null, 403)).toBe('forbidden');
    expect(requestStatus({ _status: 403 })).toBe(403);
    expect(requestStatus({ status: 403 })).toBe(403);
    expect(requestStatus({ response: { status: 403 } })).toBe(403);
  });

  it('treats other request failures as unavailable', () => {
    expect(nodeMetricsView(null, 500)).toBe('unavailable');
    expect(nodeMetricsView(undefined)).toBe('unavailable');
  });
});
