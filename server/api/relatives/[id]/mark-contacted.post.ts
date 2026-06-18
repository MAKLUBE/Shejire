import { getRouterParam, readBody } from 'h3'
import { supabase } from '../../../utils/supabase'
import { CONTACT_TYPES, assertAllowedValue, getSupabaseErrorMessage, notFound, requireString, serverError } from '../../../utils/api'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const lastContactType = requireString(body?.last_contact_type, 'last_contact_type')

  assertAllowedValue(lastContactType, 'last_contact_type', CONTACT_TYPES)

  const { data, error } = await supabase
    .from('relatives')
    .update({
      last_contact_at: new Date().toISOString(),
      last_contact_type: lastContactType,
    })
    .eq('id', id)
    .select('*')
    .maybeSingle()

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to mark relative as contacted'))
  }

  if (!data) {
    throw notFound('Relative not found')
  }

  return data
})
