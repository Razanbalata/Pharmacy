import { useState, type ReactNode } from 'react'
import { isPlatformOwner, planIncludes, useCurrentUser } from '@/entities/session'
import { AnalysisDrawer } from './AnalysisDrawer'

/**
 * Opens the smart analysis in place, as a side panel over the current page, so the
 * user stays where they were. Looks like whatever className it is given.
 */
export function SmartAnalysisButton({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const { data: user } = useCurrentUser()
  // Not on the basic plan: the button is not shown at all.
  if (user && !isPlatformOwner(user) && !planIncludes(user, 'assistant')) return null
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={className}
      >
        {children}
      </button>
      <AnalysisDrawer open={open} onClose={() => setOpen(false)} />
    </>
  )
}
