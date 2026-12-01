import { buildSteps } from './pipelineSteps';
import { AppForm } from '../ui-types';

const form = {
  source:       { type: 'github' },
  buildOptions: { deploy: true },
  details:      { name: 'myapp', namespace: 'workspace' },
  bindings:     { configurations: [], services: [] },
} as unknown as AppForm;

const actions = (deployOnly: boolean, sourceDirty = false) => buildSteps(
  'edit',
  form,
  sourceDirty,
  false,
  deployOnly,
).map((step) => step.action);

describe('buildSteps', () => {
  it('deploys the last build when opened from Deploy', () => {
    expect(actions(true)).toStrictEqual(['update', 'deploy']);
  });

  it('only updates an unchanged app in a plain edit', () => {
    expect(actions(false)).toStrictEqual(['update']);
  });

  it('rebuilds and deploys when the source changed', () => {
    expect(actions(false, true)).toStrictEqual(['update', 'deploy']);
  });
});
