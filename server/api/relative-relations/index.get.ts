import { getQuery } from 'h3'
import { supabase } from '../../utils/supabase'
import { getSupabaseErrorMessage, requirePositiveInteger, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = requirePositiveInteger(query.user_id, 'user_id')

  const { data, error } = await supabase
    .from('relative_relations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to fetch relative relations'))
  }

  return data ?? []
})

