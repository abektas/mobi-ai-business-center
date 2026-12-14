import { cn } from '@/lib/utils'

export function Switch({
  checked = false,
  onCheckedChange,
  className,
  label,
}: {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  className?: string
  label?: string
}) {
  return (
    <button
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input',
        className
      )}
      data-state={checked ? 'checked' : 'unchecked'}
      aria-checked={checked}
      aria-label={label}
      type="button"
    >
      <span
        className={cn(
          'pointer-events-none block h-3 w-3 rounded-full bg-white shadow ring-0 transition-transform',
          'data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0'
        )}
      />
    </button>
  )
}
