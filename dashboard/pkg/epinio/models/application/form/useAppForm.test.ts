import { ref } from 'vue';
import { useAppForm } from './useAppForm';
import { AppFormBuildOptions } from '../ui-types';

const saved: Partial<AppFormBuildOptions> = {
  buildMode:      'buildpack',
  builderImage:   'paketobuildpacks/builder-jammy-full:latest',
  dockerfilePath: '',
  sourcePath:     'services/hello',
  appChart:       'standard',
};

function editForm() {
  const appForm = useAppForm(ref('edit'), ref(false), ref(null));

  appForm.update.buildOptions(saved, true);

  return appForm;
}

describe('buildOptions.rebuild', () => {
  it('stays false when nothing changed', () => {
    expect(editForm().state.buildOptions.rebuild.value).toBe(false);
  });

  it.each([
    ['sourcePath', 'services/goodbye'],
    ['builderImage', 'paketobuildpacks/builder-jammy-base:latest'],
    ['buildMode', 'dockerfile'],
    ['dockerfilePath', 'Dockerfile'],
  ])('turns true when %s changes', (key, value) => {
    const appForm = editForm();

    appForm.update.buildOptions({ [key]: value });

    expect(appForm.state.buildOptions.rebuild.value).toBe(true);
  });

  it.each([
    ['appChart', 'other-chart'],
    ['deploy', false],
  ])('stays false when only %s changes', (key, value) => {
    const appForm = editForm();

    appForm.update.buildOptions({ [key]: value });

    expect(appForm.state.buildOptions.dirty.value).toBe(true);
    expect(appForm.state.buildOptions.rebuild.value).toBe(false);
  });

  it('ignores whitespace around an unchanged source path', () => {
    const appForm = editForm();

    appForm.update.buildOptions({ sourcePath: ' services/hello ' });

    expect(appForm.state.buildOptions.rebuild.value).toBe(false);
  });
});
