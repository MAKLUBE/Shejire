import { getQuery } from 'h3'
import { supabase } from '../utils/supabase'
import { getSupabaseErrorMessage, requirePositiveInteger, serverError } from '../utils/api'

function daysBetween(start: Date, end: Date) {
  const oneDay = 24 * 60 * 60 * 1000
  return Math.ceil((end.getTime() - start.getTime()) / oneDay)
}

function daysUntilBirthday(birthDate: string, today: Date) {
  const birthday = new Date(birthDate)

  if (Number.isNaN(birthday.getTime())) {
    return null
  }

  const todayStart = new Date(today)
  todayStart.setHours(0, 0, 0, 0)

  const nextBirthday = new Date(todayStart)
  nextBirthday.setHours(0, 0, 0, 0)
  nextBirthday.setMonth(birthday.getMonth(), birthday.getDate())

  if (nextBirthday < todayStart) {
    nextBirthday.setFullYear(nextBirthday.getFullYear() + 1)
  }

  return daysBetween(todayStart, nextBirthday)
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = requirePositiveInteger(query.user_id, 'user_id')

  const { data: relatives, error } = await supabase
    .from('relatives')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw serverError(getSupabaseErrorMessage(error, 'Failed to build cards'))
  }

  const now = new Date()
  const cards = []

  for (const relative of relatives ?? []) {
    const name = relative.relation_label || relative.full_name
    
    if (relative.is_alive === false) {
      cards.push({
        type: 'dua',
        relative_id: relative.id,
        title: 'Еске алу',
        message: `${name} еске алып, дұға етіңіз.`,
        action_text: 'Дұға оқу',
      })
      continue
    }

    const lastContactDate = relative.last_contact_at 
      ? new Date(relative.last_contact_at)
      : null
    const frequencyDays = relative.contact_frequency_days || 30
    const needsContact = !lastContactDate
      || Number.isNaN(lastContactDate.getTime())
      || daysBetween(lastContactDate, now) >= frequencyDays

    if (needsContact) {
      cards.push({
        type: 'contact_reminder',
        relative_id: relative.id,
        title: 'Давно не общались',
        message: `Ты давно не писал ${name}. Начни с простого "Қалайсың?"`,
        action_text: 'Связался',
      })
    }

    if (relative.birth_date) {
      const birthdayInDays = daysUntilBirthday(relative.birth_date, now)

      if (birthdayInDays !== null && birthdayInDays >= 0 && birthdayInDays <= 7) {
        cards.push({
          type: 'birthday',
          relative_id: relative.id,
          title: 'Скоро день рождения',
          message: `У ${name} день рождения через ${birthdayInDays} дн.`,
          action_text: 'Поздравить',
        })
      }
    }
  }

  return cards
})
