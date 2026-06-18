import { readBody } from 'h3'
import { supabase } from '../../utils/supabase'
import { RELATION_TYPES, assertAllowedValue, badRequest, cleanInsert, getSupabaseErrorMessage, notFound, requirePositiveInteger, requireString, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const userId = requirePositiveInteger(body?.user_id, 'user_id')
  const sourceRelativeId = requireString(body?.source_relative_id, 'source_relative_id')
  const targetRelativeId = requireString(body?.target_relative_id, 'target_relative_id')
  const relationType = requireString(body?.relation_type, 'relation_type')

  assertAllowedValue(relationType, 'relation_type', RELATION_TYPES)

  if (sourceRelativeId === targetRelativeId) {
    throw badRequest('source_relative_id and target_relative_id cannot be the same')
  }

  const { data: matchingRelatives, error: relativesError } = await supabase
    .from('relatives')
    .select('id')
    .eq('user_id', userId)
    .in('id', [sourceRelativeId, targetRelativeId])

  if (relativesError) {
    throw serverError(getSupabaseErrorMessage(relativesError, 'Failed to validate relatives'))
  }

  if ((matchingRelatives ?? []).length !== 2) {
    throw notFound('Both relatives must exist and belong to the user')
  }

  const relation = cleanInsert({
    user_id: userId,
    source_relative_id: sourceRelativeId,
    target_relative_id: targetRelativeId,
    relation_type: relationType,
  })

  const { data, error } = await supabase
    .from('relative_relations')
    .insert(relation)
    .select('*')
    .single()

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to create relative relation'))
  }

  return data
})
