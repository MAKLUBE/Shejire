import { getQuery } from 'h3'
import { supabase } from '../utils/supabase'
import { HOME_BRANCH_ORDER, JURT_GROUP_ORDER, JURT_LABELS, getSupabaseErrorMessage, notFound, requirePositiveInteger, serverError } from '../utils/api'

type BirthdayReminder = {
  relative: {
    id: string
    full_name: string
    relation_label: string | null
    gender: string | null
    photo_path: string | null
    birth_date: string
  }
  daysUntilBirthday: number
  ageTurning: number | null
}

function startOfToday() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

function daysBetween(start: Date, end: Date) {
  const oneDay = 24 * 60 * 60 * 1000
  return Math.floor((end.getTime() - start.getTime()) / oneDay)
}

function getNextBirthday(birthDate: string, today: Date) {
  const birthday = new Date(birthDate)

  if (Number.isNaN(birthday.getTime())) {
    return null
  }

  const nextBirthday = new Date(today)
  nextBirthday.setMonth(birthday.getMonth(), birthday.getDate())

  if (nextBirthday < today) {
    nextBirthday.setFullYear(nextBirthday.getFullYear() + 1)
  }

  return nextBirthday
}

function getAgeTurning(birthDate: string, nextBirthday: Date) {
  const birthday = new Date(birthDate)

  if (Number.isNaN(birthday.getTime())) {
    return null
  }

  return nextBirthday.getFullYear() - birthday.getFullYear()
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = requirePositiveInteger(query.user_id, 'user_id')

  const { data: user, error: userError } = await supabase
    .from('users')
    .select('id, telegram_id, first_name, last_name, username, photo_url, gender')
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
    .select('id, full_name, relation_label, gender, photo_path, jurt_type, is_alive, birth_date, last_contact_at, contact_frequency_days')
    .eq('user_id', userId)

  if (relativesError) {
    throw serverError(getSupabaseErrorMessage(relativesError, 'Failed to fetch relatives'))
  }

  const relativesList = relatives ?? []
  const counts = Object.fromEntries(JURT_GROUP_ORDER.map((jurtType) => [jurtType, 0])) as Record<string, number>

  for (const relative of relativesList) {
    counts[relative.jurt_type] = (counts[relative.jurt_type] ?? 0) + 1
  }

  const today = startOfToday()
  const now = new Date()

  const overdueContacts = relativesList
    .filter((relative) => {
      if (relative.is_alive === false) {
        return false
      }

      if (!relative.last_contact_at) {
        return true
      }

      const lastContactAt = new Date(relative.last_contact_at)

      if (Number.isNaN(lastContactAt.getTime())) {
        return true
      }

      const nextContactAt = new Date(lastContactAt)
      nextContactAt.setDate(nextContactAt.getDate() + (relative.contact_frequency_days || 30))

      return nextContactAt < now
    })
    .sort((a, b) => {
      if (!a.last_contact_at && b.last_contact_at) return -1
      if (a.last_contact_at && !b.last_contact_at) return 1
      if (!a.last_contact_at && !b.last_contact_at) return a.full_name.localeCompare(b.full_name)

      return new Date(a.last_contact_at).getTime() - new Date(b.last_contact_at).getTime()
    })
    .slice(0, 5)
    .map((relative) => {
      const lastContactAt = relative.last_contact_at ? new Date(relative.last_contact_at) : null
      const daysSinceContact = lastContactAt && !Number.isNaN(lastContactAt.getTime())
        ? daysBetween(lastContactAt, now)
        : null

      return {
        id: relative.id,
        full_name: relative.full_name,
        relation_label: relative.relation_label,
        gender: relative.gender,
        photo_path: relative.photo_path,
        last_contact_at: relative.last_contact_at,
        contact_frequency_days: relative.contact_frequency_days,
        days_since_contact: daysSinceContact,
      }
    })

  const birthdayReminders: BirthdayReminder[] = []

  for (const relative of relativesList) {
    if (relative.is_alive === false || !relative.birth_date) {
      continue
    }

    const nextBirthday = getNextBirthday(relative.birth_date, today)

    if (!nextBirthday) {
      continue
    }

    birthdayReminders.push({
      relative: {
        id: relative.id,
        full_name: relative.full_name,
        relation_label: relative.relation_label,
        gender: relative.gender,
        photo_path: relative.photo_path,
        birth_date: relative.birth_date,
      },
      daysUntilBirthday: daysBetween(today, nextBirthday),
      ageTurning: getAgeTurning(relative.birth_date, nextBirthday),
    })
  }

  const upcomingBirthdays = birthdayReminders
    .filter((item) => item.daysUntilBirthday >= 0 && item.daysUntilBirthday <= 30)
    .sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday)
    .slice(0, 5)
    .map((item) => ({
      id: item.relative.id,
      full_name: item.relative.full_name,
      relation_label: item.relative.relation_label,
      gender: item.relative.gender,
      photo_path: item.relative.photo_path,
      birth_date: item.relative.birth_date,
      days_until_birthday: item.daysUntilBirthday,
      age_turning: item.ageTurning,
    }))

  return {
    user,
    stats: {
      total_relatives: relativesList.length,
      oz_jurt: counts.oz_jurt ?? 0,
      nagashy_jurt: counts.nagashy_jurt ?? 0,
      kaiyn_jurt: counts.kaiyn_jurt ?? 0,
    },
    branches: HOME_BRANCH_ORDER.map((jurtType) => ({
      jurt_type: jurtType,
      label: JURT_LABELS[jurtType],
      count: counts[jurtType] ?? 0,
    })),
    reminders: {
      overdue_contacts: overdueContacts,
      upcoming_birthdays: upcomingBirthdays,
    },
    daily_word: {
      title: 'Доброе слово',
      text: 'Кто соединяет родственные связи, того соединяет Аллах.',
      source: 'Хадис, Бухари',
    },
  }
})

