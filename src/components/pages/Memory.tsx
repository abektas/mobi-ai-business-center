import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Search } from 'lucide-react'
import { MEMORY_CATEGORY_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

const CATEGORIES = ['all', 'tedarikci', 'urun', 'prosedur', 'karar', 'deneyim']

export function MemoryPage() {
  const { memory } = useDemo()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const results = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('tr-TR')
    return memory.filter((m) => {
      const inCategory = category === 'all' || m.category === category
      if (!inCategory) return false
      if (!needle) return true
      return [m.title, m.category, m.source, m.access]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(needle)
    })
  }, [memory, query, category])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Şirket Hafızası</h1>
        <p className="text-muted-foreground">
          İşletmenin kayıtlı iş bilgileri — kaynak, tarih ve erişim kapsamıyla
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Doküman ve bilgi arama</CardTitle>
          <CardDescription>
            Başlık, kaynak veya erişim kapsamına göre ara
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Örn: tedarikçi, kumaş, vade"
                className="pl-9"
                aria-label="Hafıza içinde ara"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                  className={`px-3 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    category === c
                      ? 'bg-primary text-white border-primary'
                      : 'bg-card text-muted-foreground border-border hover:bg-muted'
                  }`}
                >
                  {c === 'all' ? 'Hepsi' : MEMORY_CATEGORY_LABELS[c]}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground" role="status">
            {results.length} kayıt bulundu
          </p>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bilgi</TableHead>
                <TableHead className="text-right">Kategori</TableHead>
                <TableHead className="text-right">Kaynak</TableHead>
                <TableHead className="text-right">Tarih</TableHead>
                <TableHead className="text-right">Erişim</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    Eşleşen kayıt yok.
                  </TableCell>
                </TableRow>
              )}
              {results.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.title}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="secondary">{MEMORY_CATEGORY_LABELS[m.category] ?? m.category}</Badge>
                  </TableCell>
                  <TableCell className="text-right">{m.source}</TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">{m.date}</TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">{m.access}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Müşteriler arası hafıza paylaşımı yok. Her kayıt izlenebilirdir; ajanlar yalnızca
            yetkili oldukları içeriğe erişir.
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
