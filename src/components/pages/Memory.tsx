import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { MEMORY_ITEMS } from '@/data/demoData'

export function MemoryPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Şirket Hafızası</h1>
          <p className="text-muted-foreground">
            İşletmenin kayıtlı iş bilgileri ve kaynakları
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kayıtlı bilgiler</CardTitle>
          <CardDescription>
            Her kayıtta kaynak, tarih, sahiplik ve erişim kapsamı gösterilir.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
              {MEMORY_ITEMS.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.title}</TableCell>
                  <TableCell className="text-right">{m.category}</TableCell>
                  <TableCell className="text-right">{m.source}</TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">
                    {m.date}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">
                    {m.access}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Müşteriler arası hafıza paylaşımı yok. Her kayıt izlenebilirdir.
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
