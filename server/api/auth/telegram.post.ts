import { readBody } from 'h3'
import { supabase } from '../../utils/supabase'
import { GENDERS, assertAllowedValue, cleanInsert, getSupabaseErrorMessage, requirePositiveInteger, serverError } from '../../utils/api'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const telegramId = requirePositiveInteger(body?.telegram_id, 'telegram_id')

  assertAllowedValue(body?.gender, 'gender', GENDERS)

  const { data: existingUser, error: findError } = await supabase
    .from('users')
    .select('*')
    .eq('telegram_id', telegramId)
    .maybeSingle()

  if (findError) {
    throw serverError(getSupabaseErrorMessage(findError, 'Failed to find user'))
  }

  if (existingUser) {
    return existingUser
  }

  const newUser = cleanInsert({
    telegram_id: telegramId,
    first_name: body?.first_name,
    last_name: body?.last_name,
    username: body?.username,
    photo_url: body?.photo_url,
    gender: body?.gender ?? 'unknown',
  })

  const { data: createdUser, error: createError } = await supabase
    .from('users')
    .insert(newUser)
    .select('*')
    .single()

  if (createError) {
    throw serverError(getSupabaseErrorMessage(createError, 'Failed to create user'))
  }

  return createdUser
})

