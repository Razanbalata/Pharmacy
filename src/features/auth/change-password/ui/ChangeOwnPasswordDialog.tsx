import { cn } from '@/shared/lib/cn'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { KeyRound } from 'lucide-react'
import { z } from 'zod'
import { changeOwnPassword } from '@/entities/session'
import { applyServerErrors, useErrorText } from '@/shared/lib/forms'
import { isAcceptablePassword } from '@/shared/lib/validation'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Field, PasswordInput } from '@/shared/ui/field'
import { toast } from '@/shared/ui/toast'

const schema = z
  .object({
    currentPassword: z.string().min(1, 'validation.required'),
    password: z.string().refine(isAcceptablePassword, 'validation.password'),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    message: 'validation.passwordsDiffer',
    path: ['confirm'],
  })
  .refine((values) => values.password !== values.currentPassword, {
    message: 'validation.samePassword',
    path: ['password'],
  })

type Values = z.infer<typeof schema>
const empty: Values = { currentPassword: '', password: '', confirm: '' }

/** Anyone signed in changes their own password; the current one is asked first. */
export function ChangeOwnPasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })
  const { reset } = form

  useEffect(() => {
    if (open) reset(empty)
  }, [open, reset])

  const mutation = useMutation({
    mutationFn: (values: Values) =>
      changeOwnPassword({ currentPassword: values.currentPassword, password: values.password }),
    onSuccess: () => {
      toast.success(t('auth.change.saved'))
      onClose()
    },
    onError: (failure) => {
      const general = applyServerErrors(failure, form.setError, {
        wrongPassword: 'validation.wrongPassword',
        password: 'validation.password',
        mismatch: 'validation.passwordsDiffer',
      })
      if (general) toast.error(t(general))
    },
  })

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('auth.change.ownTitle')}
      description={t('auth.change.ownIntro')}
      footer={
        <>
          <Button type="submit" form="change-own-password" disabled={mutation.isPending}>
            {t('auth.change.ownSave')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <form
        id="change-own-password"
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="flex flex-col gap-4"
      >
        <Field
          label={t('auth.change.current')}
          error={errorText(form.formState.errors.currentPassword?.message)}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('currentPassword')}
              autoComplete="current-password"
            />
          )}
        </Field>
        <Field
          label={t('auth.change.newPassword')}
          hint={t('password.rule')}
          error={errorText(form.formState.errors.password?.message)}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('password')}
              autoComplete="new-password"
              showStrength
            />
          )}
        </Field>
        <Field
          label={t('auth.change.confirm')}
          error={errorText(form.formState.errors.confirm?.message)}
        >
          {(control) => (
            <PasswordInput {...control} {...form.register('confirm')} autoComplete="new-password" />
          )}
        </Field>
      </form>
    </Dialog>
  )
}

/** A menu row that opens the dialog; for menus that stay on screen. */
export function ChangeOwnPasswordButton({
  onClick,
  onDark = false,
}: {
  onClick: () => void
  /** Light text for the dark platform sidebar. */
  onDark?: boolean
}) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-small font-medium transition-colors',
        onDark
          ? 'text-white/85 hover:bg-white/10 hover:text-white'
          : 'text-ink hover:bg-surface-200',
      )}
    >
      <KeyRound aria-hidden className={cn('size-4', onDark ? 'text-current' : 'text-ink-muted')} />
      {t('auth.change.ownTitle')}
    </button>
  )
}
