import { getRouterParam } from 'h3'
import { supabase } from '../../utils/supabase'
import { getSupabaseErrorMessage, notFound, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  const { data, error } = await supabase
    .from('relative_relations')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to delete relative relation'))
  }

  if (!data) {
    throw notFound('Relative relation not found')
  }

  return {
    success: true,
  }
})

