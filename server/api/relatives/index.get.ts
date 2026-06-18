import { getQuery } from 'h3'
import { supabase } from '../../utils/supabase'
import { JURT_TYPES, assertAllowedValue, getSupabaseErrorMessage, requirePositiveInteger, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = requirePositiveInteger(query.user_id, 'user_id')
  const jurtType = query.jurt_type

  assertAllowedValue(jurtType, 'jurt_type', JURT_TYPES)

  let request = supabase
    .from('relatives')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (typeof jurtType === 'string' && jurtType !== '') {
    request = request.eq('jurt_type', jurtType)
  }

  const { data, error } = await request

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to fetch relatives'))
  }

  return data ?? []
})

