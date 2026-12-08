import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import {
  changeOwnPassword,
  landingPathFor,
  sessionQueries,
  type CurrentUser,
} from '@/entities/session'
import { applyServerErrors, useErrorText } from '@/shared/lib/forms'
import { isAcceptablePassword } from '@/shared/lib/validation'
import { Button } from '@/shared/ui/button'
import { Field, PasswordInput } from '@/shared/ui/field'
import { toast } from '@/shared/ui/toast'

const schema = z
  .object({
    password: z.string().refine(isAcceptablePassword, 'validation.password'),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    message: 'validation.passwordsDiffer',
    path: ['confirm'],
  })

/** A staff member on a temporary password picks their own, then goes on to their first screen. */
export function ChangePasswordForm({ user }: { user: CurrentUser }) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm: '' },
  })
  const mutation = useMutation({
    mutationFn: (password: string) => changeOwnPassword({ password }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sessionQueries.all })
      toast.success(t('auth.change.saved'))
      void navigate(landingPathFor(user), { replace: true })
    },
    onError: (failure) => applyServerErrors(failure, form.setError),
  })
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => mutation.mutate(values.password))}
      className="flex flex-col gap-4"
    >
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
      <Button type="submit" size="lg" disabled={mutation.isPending}>
        {t('auth.change.save')}
      </Button>
    </form>
  )
}
