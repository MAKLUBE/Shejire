import { createError } from 'h3'

export const JURT_TYPES = ['oz_jurt', 'nagashy_jurt', 'kaiyn_jurt'] as const
export const GENDERS = ['male', 'female', 'unknown'] as const
export const CONTACT_TYPES = ['call', 'message', 'met', 'visited', 'coffee', 'other'] as const
export const RELATION_TYPES = ['parent_of', 'spouse_of', 'sibling_of'] as const

export const JURT_LABELS = {
  oz_jurt: 'Өз жұрт',
  nagashy_jurt: 'Нағашы жұрт',
  kaiyn_jurt: 'Қайын жұрт',
} as const

export const JURT_GROUP_ORDER = ['oz_jurt', 'nagashy_jurt', 'kaiyn_jurt'] as const
export const HOME_BRANCH_ORDER = ['nagashy_jurt', 'oz_jurt', 'kaiyn_jurt'] as const

type AllowedValue = readonly string[]

export function badRequest(message: string) {
  return createError({
    statusCode: 400,
    statusMessage: message,
  })
}

export function notFound(message: string) {
  return createError({
    statusCode: 404,
    statusMessage: message,
  })
}

export function serverError(message: string) {
  return createError({
    statusCode: 500,
    statusMessage: message,
  })
}

export function requirePositiveInteger(value: unknown, fieldName: string) {
  const numberValue = Number(value)

  if (!Number.isInteger(numberValue) || numberValue <= 0) {
    throw badRequest(`${fieldName} must be a positive integer`)
  }

  return numberValue
}

export function requireString(value: unknown, fieldName: string) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest(`${fieldName} is required`)
  }

  return value.trim()
}

export function assertAllowedValue(value: unknown, fieldName: string, allowedValues: AllowedValue) {
  if (value === undefined || value === null) {
    return
  }

  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    throw badRequest(`${fieldName} must be one of: ${allowedValues.join(', ')}`)
  }
}

export function cleanInsert<T extends Record<string, unknown>>(payload: T) {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined),
  )
}

export function getSupabaseErrorMessage(error: { message?: string } | null, fallback: string) {
  return error?.message ? `${fallback}: ${error.message}` : fallback
}

export function isMissingSingleRow(error: { code?: string } | null) {
  return error?.code === 'PGRST116'
}

export function safeFileName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'photo'
}

