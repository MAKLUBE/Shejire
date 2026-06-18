import { getRouterParam, readBody } from 'h3'
import { supabase } from '../../utils/supabase'
import { CONTACT_TYPES, GENDERS, JURT_TYPES, assertAllowedValue, badRequest, cleanInsert, getSupabaseErrorMessage, notFound, requirePositiveInteger, requireString, serverError } from '../../utils/api'

const ALLOWED_FIELDS = [
  'full_name',
  'photo_path',
  'jurt_type',
  'relation_to_user',
  'relation_label',
  'gender',
  'birth_date',
  'is_alive',
  'death_date',
  'contact_frequency_days',
  'last_contact_at',
  'last_contact_type',
  'phone',
  'telegram_username',
  'instagram_username',
  'notes',
]

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)

  assertAllowedValue(body?.jurt_type, 'jurt_type', JURT_TYPES)
  assertAllowedValue(body?.gender, 'gender', GENDERS)
  assertAllowedValue(body?.last_contact_type, 'last_contact_type', CONTACT_TYPES)

  if (body?.full_name !== undefined) {
    requireString(body.full_name, 'full_name')
  }

  if (body?.relation_to_user !== undefined) {
    requireString(body.relation_to_user, 'relation_to_user')
  }

  if (body?.contact_frequency_days !== undefined) {
    requirePositiveInteger(body.contact_frequency_days, 'contact_frequency_days')
  }

  const updates = cleanInsert(
    Object.fromEntries(ALLOWED_FIELDS.map((field) => [field, body?.[field]])),
  )

  if (Object.keys(updates).length === 0) {
    throw badRequest('No valid fields provided for update')
  }

  const { data, error } = await supabase
    .from('relatives')
    .update(updates)
    .eq('id', id)
    .select('*')
    .maybeSingle()

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to update relative'))
  }

  if (!data) {
    throw notFound('Relative not found')
  }

  return data
})
