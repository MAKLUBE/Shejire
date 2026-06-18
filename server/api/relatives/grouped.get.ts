import { getQuery } from 'h3'
import { supabase } from '../../utils/supabase'
import { JURT_GROUP_ORDER, JURT_LABELS, getSupabaseErrorMessage, notFound, requirePositiveInteger, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = requirePositiveInteger(query.user_id, 'user_id')

  const { data: user, error: userError } = await supabase
    .from('users')
    .select('id')
    .eq('id', userId)
    .maybeSingle()

  if (userError) {
    throw serverError(getSupabaseErrorMessage(userError, 'Failed to fetch user'))
  }

  if (!user) {
    throw notFound('User not found')
  }

  const { data: relatives, error: relativesError } = await supabase
    .from('relatives')
    .select('id, full_name, relation_to_user, relation_label, gender, photo_path, phone, telegram_username, instagram_username, last_contact_at, last_contact_type, contact_frequency_days, birth_date, is_alive, death_date, notes, jurt_type')
    .eq('user_id', userId)
    .order('full_name', { ascending: true })

  if (relativesError) {
    throw serverError(getSupabaseErrorMessage(relativesError, 'Failed to fetch grouped relatives'))
  }

  const relativesList = relatives ?? []

  return {
    groups: JURT_GROUP_ORDER.map((jurtType) => {
      const groupRelatives = relativesList
        .filter((relative) => relative.jurt_type === jurtType)
        .map(({ jurt_type: _jurtType, ...relative }) => relative)

      return {
        jurt_type: jurtType,
        label: JURT_LABELS[jurtType],
        count: groupRelatives.length,
        relatives: groupRelatives,
      }
    }),
  }
})

