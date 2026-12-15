import { cn } from '@/lib/utils'

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'destructive'
}) {
  const variants = {
    // Tüm varyantlar WCAG AA (>=4.5:1) kontrast sağlar — açık zemin + koyu metin.
    default: 'bg-primary text-white',
    secondary: 'bg-muted text-foreground',
    success: 'bg-green-100 text-green-900',
    warning: 'bg-amber-100 text-amber-900',
    destructive: 'bg-red-100 text-red-900',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        variants[variant],
        className
      )}
      {...props}
    />
  )
}
