// Checks a path inside the application sources against the rules the server
// applies to it (validateRelativeAppPath in epinio), so the form can say why
// a path is refused before the build does. Returns the l10n error key under
// epinio.applications.steps.source.sourcePath.error, or '' when it is valid.
// An empty path is valid: it means the sources root.
export function sourcePathError(value?: string): string {
  const trimmed = (value || '').trim();

  if (!trimmed) {
    return '';
  }
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('\\') ||
    /^[A-Za-z]:[\\/]/.test(trimmed)
  ) {
    return 'absolute';
  }

  const normalized = trimmed.replace(/\\/g, '/');

  if (normalized.split('/').some((part) => part === '..')) {
    return 'parent';
  }
  if (!/^[A-Za-z0-9._/-]+$/.test(normalized)) {
    return 'chars';
  }

  return '';
}
