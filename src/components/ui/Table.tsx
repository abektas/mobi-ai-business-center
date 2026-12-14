import { cn } from '@/lib/utils'

export function Table({
  children,
  className,
  ...props
}: React.ComponentPropsWithRef<'table'> & { children: React.ReactNode; className?: string }) {
  return (
    <div className="rounded-md border border-border overflow-hidden">
      <table className={cn('w-full text-sm', className)} {...props}>
        {children}
      </table>
    </div>
  )
}

export function TableHeader({ className, ...props }: React.ComponentPropsWithRef<'thead'>) {
  return <thead className={cn('bg-muted/50', className)} {...props} />
}

export function TableBody({ className, ...props }: React.ComponentPropsWithRef<'tbody'>) {
  return <tbody className={cn('divide-y divide-border', className)} {...props} />
}

export function TableRow({ className, ...props }: React.ComponentPropsWithRef<'tr'>) {
  return <tr className={cn('hover:bg-muted/50 transition-colors', className)} {...props} />
}

export function TableHead({
  className,
  ...props
}: React.ComponentPropsWithRef<'th'> & { children: React.ReactNode }) {
  return (
    <th
      className={cn(
        'h-11 px-4 text-left align-middle font-medium text-muted-foreground',
        className
      )}
      {...props}
    />
  )
}

export function TableCell({
  className,
  ...props
}: React.ComponentPropsWithRef<'td'> & { children: React.ReactNode }) {
  return (
    <td className={cn('p-4 align-middle', className)} {...props} />
  )
}
