import { toApp, appToBuiltImageDeployRequest } from './mappers';
import { ApiApp } from './api-types';
import { App } from './ui-types';

const image = 'registry.example/apps/workspace-myapp:stage1';

const gitOrigin = {
  kind:  'git',
  git:  {
    repository: 'https://github.com/epinio/example-go',
    revision:   'abc123',
    branch:     'main',
    provider:   'github',
  },
};

function apiApp(overrides: Partial<ApiApp> = {}): ApiApp {
  return {
    meta:          { name: 'myapp', namespace: 'workspace' },
    configuration: { instances: 1, routes: [] },
    image_url:     '',
    origin:        gitOrigin,
    stage_id:      'stage1',
    staging:       {},
    stagingstatus: '',
    status:        'built',
    statusmessage: '',
    blobuid:       '',
    ...overrides,
  } as ApiApp;
}

describe('toApp', () => {
  it('maps the built image and build status', () => {
    const app = toApp(apiApp({
      built_image_url: image,
      buildstatus:     'build',
    }));

    expect(app.builtImageUrl).toBe(image);
    expect(app.buildStatus).toBe('build');
    expect(app.status).toBe('built');
  });
});

describe('appToBuiltImageDeployRequest', () => {
  const built = (overrides: Partial<App> = {}): App => ({
    ...toApp(apiApp({
      built_image_url: image,
    })),
    ...overrides,
  });

  it('deploys the built image without rebuilding', () => {
    const request = appToBuiltImageDeployRequest(built());

    expect(request.image).toBe(image);
    expect(request.stage).toStrictEqual({ id: 'stage1' });
    expect(request.app)
      .toStrictEqual({ name: 'myapp', namespace: 'workspace' });
    expect(request.blobUid).toBeUndefined();
    expect(request.builderImage).toBeUndefined();
  });

  it('keeps the git origin of the build', () => {
    const request = appToBuiltImageDeployRequest(built());

    expect(request.origin.git?.repository)
      .toBe('https://github.com/epinio/example-go');
    expect(request.origin.git?.revision).toBe('abc123');
  });

  it('refuses an app that has no built image', () => {
    const app = built({ builtImageUrl: undefined });

    expect(() => appToBuiltImageDeployRequest(app))
      .toThrow('No built image to deploy');
  });
});
