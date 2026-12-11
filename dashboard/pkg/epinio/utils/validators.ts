import { t } from '../src/i18n';

type Translate = (
  key: string,
  params?: Record<string, unknown>,
) => string

interface CharacterOptions {
  validChars?: string
  invalidChars?: string
}

interface KubernetesNameOptions extends CharacterOptions {
  forHostname?: boolean
  errorKey?: string
  maxLength?: number
  minLength?: number
}

/**
 * Validates characters against an allowed or disallowed character set.
 */
export function validateChars(
  value: string,
  options: CharacterOptions,
  displayKey: string,
  errors: string[] = [],
): string[] {
  const { validChars, invalidChars } = options

  const patterns = []

  if (validChars) {
    patterns.push(`[^${validChars}]`)
  }

  if (invalidChars) {
    patterns.push(`[${invalidChars}]`)
  }

  if (!patterns.length) {
    return errors
  }

  const regex = new RegExp(patterns.join('|'), 'g')
  const matches = [...new Set(value.match(regex) || [])]

  if (matches.length) {
    const chars = matches
      .map((char) => (char === ' ' ? '[space]' : char))
      .join(' ')

    errors.push(
      t('validation.chars', {
        key: displayKey,
        count: matches.length,
        chars,
      }),
    )
  }

  return errors
}

/**
 * Validates a Kubernetes DNS label or hostname.
 */
export function validateKubernetesName(
  label: string,
  displayKey: string,
  options: KubernetesNameOptions = {},
  errors: string[] = [],
): string[] {
  const {
    invalidChars,
    forHostname = false,
    errorKey = forHostname ? 'hostname' : 'label',
    maxLength = 63,
    minLength = 1,
    validChars = 'A-Za-z0-9-',
  } = options

  const translate = (rule: string, params = {}) =>
    t(`validation.dns.${errorKey}.${rule}`, {
      key: displayKey,
      ...params,
    })

  // Validate allowed characters
  validateChars(label, { validChars, invalidChars }, displayKey, errors)

  // Validate starting and ending characters
  if (label.startsWith('-')) {
    errors.push(translate('startHyphen'))
  }

  if (label.endsWith('-')) {
    errors.push(translate('endHyphen'))
  }

  // Validate length
  if (label.length < minLength) {
    errors.push(translate('emptyLabel', { min: minLength }))
  } else if (label.length > maxLength) {
    errors.push(translate('tooLongLabel', { max: maxLength }))
  }

  return errors
}