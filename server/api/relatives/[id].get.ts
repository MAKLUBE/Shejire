import { getRouterParam } from 'h3'
import { supabase } from '../../utils/supabase'
import { getSupabaseErrorMessage, notFound, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  const { data, error } = await supabase
    .from('relatives')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to fetch relative'))
  }

  if (!data) {
    throw notFound('Relative not found')
  }

  return data
})

