import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { markRefillReminded, refillQueries, type RefillPlan } from '@/entities/dispensing/refill'
import { pharmacyQueries } from '@/entities/pharmacy'
import { cn } from '@/shared/lib/cn'
import { whatsappLink } from '@/shared/lib/validation'
import { buttonVariants } from '@/shared/ui/button'

/**
 * Opens WhatsApp with a reminder ready to send, and notes that it went out. The message names the
 * medicine and the pharmacy, nothing more.
 */
export function RefillReminderLink({ plan }: { plan: RefillPlan }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: profile } = useQuery(pharmacyQueries.profile())
  const mark = useMutation({
    mutationFn: () => markRefillReminded(plan.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: refillQueries.all }),
  })
  if (!plan.customer.phone) return null

  const message = t(plan.daysLeft < 0 ? 'refills.message.late' : 'refills.message.soon', {
    name: plan.customer.name,
    product: plan.product.name,
    pharmacy: profile?.name ?? '',
  })

  return (
    <a
      href={whatsappLink(plan.customer.phone, message)}
      target="_blank"
      rel="noreferrer"
      onClick={() => mark.mutate()}
      aria-label={t('refills.remindFor', { name: plan.customer.name })}
      className={cn(
        buttonVariants({ size: 'sm', variant: plan.remindedAt ? 'ghost' : 'secondary' }),
      )}
    >
      {plan.remindedAt ? t('refills.remindAgain') : t('refills.remind')}
    </a>
  )
}
