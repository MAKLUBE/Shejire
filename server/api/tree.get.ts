import { getQuery } from 'h3'
import { supabase } from '../utils/supabase'
import { JURT_TYPES, assertAllowedValue, getSupabaseErrorMessage, requirePositiveInteger, serverError } from '../utils/api'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = requirePositiveInteger(query.user_id, 'user_id')
  const jurtType = query.jurt_type

  assertAllowedValue(jurtType, 'jurt_type', JURT_TYPES)

  let relativesRequest = supabase
    .from('relatives')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (typeof jurtType === 'string' && jurtType !== '') {
    relativesRequest = relativesRequest.eq('jurt_type', jurtType)
  }

  const { data: relatives, error: relativesError } = await relativesRequest

  if (relativesError) {
    throw serverError(getSupabaseErrorMessage(relativesError, 'Failed to fetch tree relatives'))
  }

  const relativeIds = new Set((relatives ?? []).map((relative) => relative.id))

  const { data: relations, error: relationsError } = await supabase
    .from('relative_relations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (relationsError) {
    throw serverError(getSupabaseErrorMessage(relationsError, 'Failed to fetch tree relations'))
  }

  const filteredRelations = typeof jurtType === 'string' && jurtType !== ''
    ? (relations ?? []).filter((relation) => (
        relativeIds.has(relation.source_relative_id)
        || relativeIds.has(relation.target_relative_id)
      ))
    : relations ?? []

  return {
    relatives: relatives ?? [],
    relations: filteredRelations,
  }
})

