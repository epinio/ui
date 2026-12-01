import { sourcePathError } from './appPath';
import {
  appFormToAppDeployRequest,
  appFormToAppStageRequest,
} from '../models/application/mappers';
import { AppForm } from '../models/application/ui-types';
import { APPLICATION_BUILD_MODE, APPLICATION_SOURCE_TYPE } from '../types';

describe('sourcePathError', () => {
  it.each([
    [undefined, ''],
    ['', ''],
    ['  ', ''],
    ['.', ''],
    ['services/api', ''],
    ['services/api/', ''],
    ['/etc', 'absolute'],
    ['\\etc', 'absolute'],
    ['C:/app', 'absolute'],
    ['../other', 'parent'],
    ['services/../../x', 'parent'],
    ['services\\..\\x', 'parent'],
    ['my app', 'chars'],
    ['svc;rm', 'chars'],
  ])('checks %p as %p', (value, expected) => {
    expect(sourcePathError(value)).toBe(expected);
  });
});

function form(
  type: string,
  buildMode: string,
  sourcePath?: string,
): AppForm {
  return {
    source:       { type, gitUrl: { url: 'https://x.io/r.git' } },
    buildOptions: { buildMode, sourcePath, deploy: true },
    details:      { name: 'app', namespace: 'workspace' },
    bindings:     { configurations: [], services: [] },
  } as unknown as AppForm;
}

describe('source path in build requests', () => {
  const { GIT_URL, CONTAINER_URL } = APPLICATION_SOURCE_TYPE;
  const { BUILDPACK, DOCKERFILE } = APPLICATION_BUILD_MODE;

  it.each([
    ['a buildpack path', GIT_URL, BUILDPACK, 'services/api', 'services/api'],
    ['a trimmed buildpack path', GIT_URL, BUILDPACK, ' svc ', 'svc'],
    ['an empty field as the root', GIT_URL, BUILDPACK, '', '.'],
    ['an unset field as the root', GIT_URL, BUILDPACK, undefined, '.'],
    ['nothing for a Dockerfile build', GIT_URL, DOCKERFILE, 'svc', undefined],
    ['nothing for an image', CONTAINER_URL, BUILDPACK, 'svc', undefined],
  ])('sends %s', (_, type, buildMode, sourcePath, expected) => {
    const appForm = form(type, buildMode, sourcePath);

    expect(appFormToAppStageRequest(appForm).sourcePath).toBe(expected);
    expect(appFormToAppDeployRequest(appForm).sourcePath).toBe(expected);
  });
});
