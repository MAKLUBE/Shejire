import { readBody } from 'h3'
import { supabase } from '../../utils/supabase'
import { CONTACT_TYPES, GENDERS, JURT_TYPES, assertAllowedValue, cleanInsert, getSupabaseErrorMessage, requirePositiveInteger, requireString, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const userId = requirePositiveInteger(body?.user_id, 'user_id')
  const fullName = requireString(body?.full_name, 'full_name')
  const jurtType = requireString(body?.jurt_type, 'jurt_type')
  const relationToUser = requireString(body?.relation_to_user, 'relation_to_user')

  assertAllowedValue(jurtType, 'jurt_type', JURT_TYPES)
  assertAllowedValue(body?.gender, 'gender', GENDERS)
  assertAllowedValue(body?.last_contact_type, 'last_contact_type', CONTACT_TYPES)

  if (body?.contact_frequency_days !== undefined) {
    requirePositiveInteger(body.contact_frequency_days, 'contact_frequency_days')
  }

  const relative = cleanInsert({
    user_id: userId,
    full_name: fullName,
    photo_path: body?.photo_path,
    jurt_type: jurtType,
    relation_to_user: relationToUser,
    relation_label: body?.relation_label,
    gender: body?.gender ?? 'unknown',
    birth_date: body?.birth_date,
    is_alive: body?.is_alive,
    death_date: body?.death_date,
    contact_frequency_days: body?.contact_frequency_days,
    last_contact_at: body?.last_contact_at,
    last_contact_type: body?.last_contact_type,
    phone: body?.phone,
    telegram_username: body?.telegram_username,
    instagram_username: body?.instagram_username,
    notes: body?.notes,
  })

  const { data, error } = await supabase
    .from('relatives')
    .insert(relative)
    .select('*')
    .single()

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to create relative'))
  }

  return data
})

