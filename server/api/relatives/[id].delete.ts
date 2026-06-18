import { getRouterParam } from 'h3'
import { supabase } from '../../utils/supabase'
import { getSupabaseErrorMessage, notFound, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  const { data, error } = await supabase
    .from('relatives')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to delete relative'))
  }

  if (!data) {
    throw notFound('Relative not found')
  }

  return {
    success: true,
  }
})

