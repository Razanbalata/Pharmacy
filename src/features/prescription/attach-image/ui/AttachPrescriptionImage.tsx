import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { invoiceQueries } from '@/entities/invoice'
import { prescriptionQueries, uploadPrescriptionImage } from '@/entities/dispensing/prescription'
import { toast } from '@/shared/ui/toast'

const MAX_BYTES = 4 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']

/** Adds (or replaces) the photo of a prescription, from the invoice it was sold on. */
export function AttachPrescriptionImage({
  prescriptionId,
  hasImage,
}: {
  prescriptionId: number
  hasImage: boolean
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const inputId = useId()
  const upload = useMutation({
    mutationFn: (file: File) => uploadPrescriptionImage(prescriptionId, file),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: invoiceQueries.all }),
        queryClient.invalidateQueries({ queryKey: prescriptionQueries.all }),
      ])
      toast.success(t('prescriptions.imageSaved'))
    },
    onError: () => toast.error(t('prescriptions.imageFailed')),
  })

  return (
    <label
      htmlFor={inputId}
      className="cursor-pointer text-small font-semibold text-brand-strong hover:underline"
    >
      {hasImage ? t('prescriptions.replaceImage') : t('prescriptions.addImage')}
      <input
        id={inputId}
        type="file"
        accept={TYPES.join(',')}
        className="sr-only"
        disabled={upload.isPending}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
            toast.error(t('prescriptions.imageFailed'))
            return
          }
          upload.mutate(file)
        }}
      />
    </label>
  )
}
