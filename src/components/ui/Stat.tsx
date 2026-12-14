import { Badge } from '@/components/ui/Badge'

export function Stat({
  value,
  label,
  trend,
  icon,
}: {
  value: string | number
  label: string
  trend?: string | React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        {icon && <div className="p-2 rounded-lg bg-muted">{icon}</div>}
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        {trend && (
          <span className="ml-auto text-xs font-medium">
            {typeof trend === 'string' ? (
              <Badge variant={trend.startsWith('+') ? 'success' : 'warning'}>{trend}</Badge>
            ) : (
              trend
            )}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-foreground">{value}</div>
    </div>
  )
}
