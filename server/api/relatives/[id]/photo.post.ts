import { getHeader, getRouterParam, readBody, readMultipartFormData } from 'h3'
import { supabase } from '../../../utils/supabase'
import { badRequest, getSupabaseErrorMessage, notFound, safeFileName, serverError } from '../../../utils/api'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  const { data: relative, error: findError } = await supabase
    .from('relatives')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (findError) {
    throw serverError(getSupabaseErrorMessage(findError, 'Failed to find relative'))
  }

  if (!relative) {
    throw notFound('Relative not found')
  }

  let photoPath = ''
  const contentType = getHeader(event, 'content-type') || ''

  if (contentType.includes('multipart/form-data')) {
    const formData = await readMultipartFormData(event)
    const file = formData?.find((item) => item.name === 'file' && item.filename)

    if (!file?.data || !file.filename) {
      throw badRequest('Multipart form must include a file field named "file"')
    }

    const fileName = `${Date.now()}-${safeFileName(file.filename)}`
    photoPath = `user_${relative.user_id}/${relative.id}/${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('relative-photos')
      .upload(photoPath, file.data, {
        contentType: file.type || 'application/octet-stream',
        upsert: true,
      })

    if (uploadError) {
      throw serverError(getSupabaseErrorMessage(uploadError, 'Failed to upload relative photo'))
    }
  } else {
    const body = await readBody(event)

    if (typeof body?.photo_path !== 'string' || body.photo_path.trim() === '') {
      throw badRequest('Upload a file field named "file" or provide photo_path')
    }

    photoPath = body.photo_path.trim()
  }

  const { data: updatedRelative, error: updateError } = await supabase
    .from('relatives')
    .update({ photo_path: photoPath })
    .eq('id', id)
    .select('*')
    .maybeSingle()

  if (updateError) {
    throw serverError(getSupabaseErrorMessage(updateError, 'Failed to update relative photo path'))
  }

  return updatedRelative
})
