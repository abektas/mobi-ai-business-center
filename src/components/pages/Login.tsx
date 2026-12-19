import { useState } from 'react'
import { Lock, LogIn, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card'

const BUSINESSES = [
  { id: 'b-1', name: 'Örnek Mobilya A.Ş.', sector: 'Mobilya üretimi', city: 'İnegöl, Bursa' },
  { id: 'b-2', name: 'Akdeniz Tekstil Ltd.', sector: 'Tekstil', city: 'İstanbul' },
  { id: 'b-3', name: 'Ege Gıda Sanayi', sector: 'Gıda', city: 'İzmir' },
]

export default function LoginPage({ onLogin }: { onLogin: (businessId: string) => void }) {
  const [password, setPassword] = useState('')
  const [businessId, setBusinessId] = useState(BUSINESSES[0].id)
  const [error, setError] = useState('')

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!password) {
      setError('Şifre alanı boş bırakılamaz.')
      return
    }
    onLogin(businessId)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <Card className="w-full max-w-md mobi-shadow-md mobi-radius-lg border border-border">
        <CardHeader className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Building2 className="h-8 w-8 text-primary" />
            <span className="mobi-h1 font-semibold text-foreground">Mobi AI</span>
          </div>
          <CardTitle className="text-sm">İşletme giriş paneli</CardTitle>
          <CardDescription>
            Hermes özel ajanlarınızı yönetin, sonuçları takip edin, onay verin ve gelen kutunuzu kontrol edin.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="business-select" className="mobi-label block text-muted-foreground">
              İşletme
            </label>
            <select
              id="business-select"
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className="w-full h-10 rounded-mobi-sm border border-input bg-input px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              {BUSINESSES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {b.city}
                </option>
              ))}
            </select>
            <p className="mobi-small text-muted-foreground">
              Seçtiğiniz işletmenin kendi Hermes özel ajanlarını görürsünüz. İşletmeler arasında veri paylaşımı yoktur.
            </p>
          </div>
          <div className="space-y-2">
            <label htmlFor="login-password" className="mobi-label block text-muted-foreground">
              Şifre
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="login-password"
                type="password"
                placeholder="Şifrenizi girin"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10"
              />
              <button
                type="button"
                onClick={handleSubmit}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-primary hover:text-primary-hover transition-colors p-1"
              >
                Giriş
              </button>
            </div>
          </div>
          {error && (
            <div className="rounded-mobi-sm border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}
          <p className="mobi-small text-muted-foreground">
            Bu demo ortamında şifre doğrulama gerçek değildir. Gerçek kurulumda kimlik doğrulama OIDC + yerel yedekle yapılacaktır.
          </p>
        </CardContent>
        <CardFooter className="flex justify-end pt-4">
          <button onClick={handleSubmit} className="w-full h-10 px-3 py-2 bg-primary text-white rounded-mobi-sm font-medium text-sm hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors">
            <LogIn className="h-4 w-4 mr-2" /> İşletmeye gir
          </button>
        </CardFooter>
      </Card>
    </div>
  )
}
