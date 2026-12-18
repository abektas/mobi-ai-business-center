import { useState } from 'react'
import {
  User, Users, ClipboardList, Plug, Cpu, ShieldAlert, Play, Eye, Save, ArrowLeft, ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Switch'
import { WORKERS, INTEGRATIONS } from '@/data/demoData'
import { ORG_ROLE_LABELS } from '@/data/demoData'

type Step =
  | 'tur' | 'bilgi' | 'akis' | 'entegrasyon' | 'model' | 'test' | 'inceleme' | 'yayın'

const STEP_LABELS: Record<Step, string> = {
  tur: '1. İşçi türü',
  bilgi: '2. Temel bilgiler',
  akis: '3. Görev akışı',
  entegrasyon: '4. Entegrasyonlar',
  model: '5. Model ve ayarlar',
  test: '6. Test',
  inceleme: '7. Yayın öncesi inceleme',
  yayın: '8. Sürüm ve yayın',
}

export default function StudioPage() {
  const [step, setStep] = useState<Step>('tur')
  const [form, setForm] = useState({
    orgRole: 'specialist' as 'manager' | 'advisor' | 'specialist',
    name: '',
    role: '',
    purpose: '',
    authorityLimit: '',
    handoff: '',
    workflow: '',
    nextStep: '',
    needsApproval: false,
    integrations: [] as string[],
    model: 'yerel' as 'yerel' | 'bulut',
    temperature: 0.7,
    testPassed: false,
  })

  const isLast = step === 'yayın'
  const isFirst = step === 'tur'

  const next = () => {
    const order: Step[] = [
      'tur', 'bilgi', 'akis', 'entegrasyon', 'model', 'test', 'inceleme', 'yayın',
    ]
    setStep(order[order.indexOf(step) + 1])
  }
  const prev = () => {
    const order: Step[] = [
      'tur', 'bilgi', 'akis', 'entegrasyon', 'model', 'test', 'inceleme', 'yayın',
    ]
    setStep(order[order.indexOf(step) - 1])
  }

  const progress = (['tur', 'bilgi', 'akis', 'entegrasyon', 'model', 'test', 'inceleme', 'yayın'].indexOf(step) + 1) / 8

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">AI Çalışanı Oluşturma Stüdyosu</h1>
      <CardDescription>
        Yeni bir Hermes özel ajanı yapılandırın. 8 adımda işçi türünden yayına kadar.
      </CardDescription>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {STEP_LABELS[step]}
          <span className="mx-1">·</span>
          <span className="font-medium">{Math.round(progress * 100)}%</span>
        </div>
      </div>

      {/* Step progress */}
      <div className="w-full h-1 bg-border rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-none transition-all duration-300"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Content */}
      <Card className="mobi-shadow-sm mobi-radius-md">
        {step === 'tur' && <TurStep next={next} form={form} setForm={setForm} />}
        {step === 'bilgi' && <BilgiStep prev={prev} next={next} form={form} setForm={setForm} />}
        {step === 'akis' && <AkisStep prev={prev} next={next} form={form} setForm={setForm} />}
        {step === 'entegrasyon' && (
          <EntegrasyonStep prev={prev} next={next} form={form} setForm={setForm} />
        )}
        {step === 'model' && <ModelStep prev={prev} next={next} form={form} setForm={setForm} />}
        {step === 'test' && <TestStep prev={prev} next={next} form={form} setForm={setForm} />}
        {step === 'inceleme' && <IncelemeStep prev={prev} next={next} form={form} />}
        {step === 'yayın' && <YayinStep form={form} />}
      </Card>

      {/* Navigation */}
      <div className="flex justify-between items-center">
        <Button
          variant="outline"
          onClick={prev}
          disabled={isFirst}
          className="px-4 py-2"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Geri
        </Button>
        <div className="flex items-center gap-2">
          {!isLast ? (
            <Button onClick={next} className="px-4 py-2">
              İleri <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button variant="destructive" onClick={() => {}} className="px-4 py-2">
              <Save className="h-4 w-4 mr-2" /> Sürümü kaydet ve yayınla
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- 1. İşçi türü ---------- */
function TurStep({ next, form, setForm }: { next: () => void; form: any; setForm: any }) {
  return (
    <CardContent className="pt-6 space-y-5">
      <div className="space-y-3">
        <CardHeader>
          <CardTitle className="text-base">İşçi türünü seçin</CardTitle>
          <CardDescription>
            Bu ajanın organizasyondaki rolü. Danışman, yöneticiden bağımsız olarak riskli işlemi durdurabilir.
          </CardDescription>
        </CardHeader>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['manager', 'advisor', 'specialist'] as const).map((role) => (
            <button
              key={role}
              onClick={() => setForm({ ...form, orgRole: role })}
              className={`w-full p-4 rounded-mobi-md border ${
                form.orgRole === role
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border bg-card text-foreground hover:bg-muted'
              } transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
            >
              <div className="flex items-center gap-2 mb-2">
                {role === 'manager' && <Users className="h-5 w-5" />}
                {role === 'advisor' && <ShieldAlert className="h-5 w-5 text-destructive" />}
                {role === 'specialist' && <User className="h-5 w-5" />}
                <span className="font-medium">{ORG_ROLE_LABELS[role]}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {role === 'manager'
                  ? 'İşleri planlar, dağıtır ve sonuçları birleştirir.'
                  : role === 'advisor'
                    ? 'Bağımsız denetçi; yetkisiz işlemi durdurur.'
                    : 'Tek bir alanda çalışır; tek bir göreve odaklanır.'}
              </p>
            </button>
          ))}
        </div>
      </div>
      <CardFooter className="pt-6">
        <Button onClick={next} className="w-full">
          Temel bilgilere geç <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </CardContent>
  )
}

/* ---------- 2. Temel bilgiler ---------- */
function BilgiStep({ prev, next, form, setForm }: { prev: () => void; next: () => void; form: any; setForm: any }) {
  return (
    <CardContent className="pt-6 space-y-4">
      <CardHeader>
        <CardTitle className="text-base">Temel bilgiler</CardTitle>
        <CardDescription>
          Ajanın adı, görevi ve yetki sınırını tanımlayın.
        </CardDescription>
      </CardHeader>
      <div className="space-y-4">
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">Ad</label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Örn. Satış Asistanı"
            className="w-full"
          />
        </div>
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">Görev tanımı</label>
          <Input
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            placeholder="Örn. Teklif hazırlama ve müşteri takibi"
            className="w-full"
          />
        </div>
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">Amaç (müşteri dilinde)</label>
          <Input
            value={form.purpose}
            onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            placeholder="Örn. Gelen talebi karşılar, teklifi hazırlar."
            className="w-full"
          />
        </div>
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">Yetki sınırı</label>
          <Input
            value={form.authorityLimit}
            onChange={(e) => setForm({ ...form, authorityLimit: e.target.value })}
            placeholder="Örn. Teklifi kendi başına gönderemez; indirim onayı insana gider."
            className="w-full"
          />
        </div>
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">İnsana devir noktası</label>
          <Input
            value={form.handoff}
            onChange={(e) => setForm({ ...form, handoff: e.target.value })}
            placeholder="Örn. Teklif gönderimi ve indirim kararı insana gider."
            className="w-full"
          />
        </div>
      </div>
      <CardFooter className="pt-6 flex justify-between items-center">
        <Button variant="outline" onClick={prev} className="px-4 py-2">
          <ArrowLeft className="h-4 w-4 mr-2" /> Önceki
        </Button>
        <Button onClick={next} disabled={!form.name || !form.role} className="px-4 py-2">
          Görev akışına geç <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </CardContent>
  )
}

/* ---------- 3. Görev akışı ---------- */
function AkisStep({ prev, next, form, setForm }: { prev: () => void; next: () => void; form: any; setForm: any }) {
  return (
    <CardContent className="pt-6 space-y-4">
      <CardHeader>
        <CardTitle className="text-base">Görev akışı</CardTitle>
        <CardDescription>
          Bu ajanın yürüteceği iş akışını ve sıradaki adımı tanımlayın.
        </CardDescription>
      </CardHeader>
      <div className="space-y-4">
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">İş akışı adı</label>
          <Input
            value={form.workflow}
            onChange={(e) => setForm({ ...form, workflow: e.target.value })}
            placeholder="Örn. Müşteri teklif talebi"
            className="w-full"
          />
        </div>
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">Sıradaki adım</label>
          <Input
            value={form.nextStep}
            onChange={(e) => setForm({ ...form, nextStep: e.target.value })}
            placeholder="Örn. İnsan onayı → teklif müşteriye gönderilir"
            className="w-full"
          />
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={form.needsApproval}
            onCheckedChange={(checked) => setForm({ ...form, needsApproval: checked })}
          />
          <label className="text-sm text-muted-foreground cursor-pointer">
            İnsan onayı gerekiyor
          </label>
        </div>
        {form.needsApproval && (
          <div className="rounded-mobi-sm border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Onay gerekliyse işlem, sonuçlanmadan önce yetkili kişiye gider.
          </div>
        )}
      </div>
      <CardFooter className="pt-6 flex justify-between items-center">
        <Button variant="outline" onClick={prev} className="px-4 py-2">
          <ArrowLeft className="h-4 w-4 mr-2" /> Önceki
        </Button>
        <Button onClick={next} disabled={!form.workflow || !form.nextStep} className="px-4 py-2">
          Entegrasyonlara geç <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </CardContent>
  )
}

/* ---------- 4. Entegrasyonlar ---------- */
function EntegrasyonStep({ prev, next, form, setForm }: { prev: () => void; next: () => void; form: any; setForm: any }) {
  return (
    <CardContent className="pt-6 space-y-4">
      <CardHeader>
        <CardTitle className="text-base">Entegrasyonlar</CardTitle>
        <CardDescription>
          Bu ajanın erişebileceği sistemleri seçin. Tümü demo — gerçek bağlantı yok.
        </CardDescription>
      </CardHeader>
      <div className="space-y-3">
        {INTEGRATIONS.map((i) => (
          <label key={i.id} className="flex items-center justify-between p-3 rounded-mobi-sm border border-border bg-card hover:bg-muted cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={form.integrations.includes(i.id)}
                onChange={(e) => {
                  const checked = e.target.checked
                  setForm({
                    ...form,
                    integrations: checked
                      ? [...form.integrations, i.id]
                      : form.integrations.filter((id: string) => id !== i.id),
                  })
                }}
                className="rounded-mobi-sm border border-input text-primary focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div>
                <div className="text-sm font-medium text-foreground">{i.name}</div>
                <div className="text-xs text-muted-foreground">{i.kind} · {i.note}</div>
              </div>
            </div>
            <Badge
              variant={form.integrations.includes(i.id) ? 'secondary' : 'default'}
              className="text-xs"
            >
              {form.integrations.includes(i.id) ? 'Seçili' : 'Seç'}
            </Badge>
          </label>
        ))}
      </div>
      <CardFooter className="pt-6 flex justify-between items-center">
        <Button variant="outline" onClick={prev} className="px-4 py-2">
          <ArrowLeft className="h-4 w-4 mr-2" /> Önceki
        </Button>
        <Button onClick={next} className="px-4 py-2">
          Model ve ayarlara geç <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </CardContent>
  )
}

/* ---------- 5. Model ve ayarlar ---------- */
function ModelStep({ prev, next, form, setForm }: { prev: () => void; next: () => void; form: any; setForm: any }) {
  return (
    <CardContent className="pt-6 space-y-5">
      <CardHeader>
        <CardTitle className="text-base">Model ve ayarlar</CardTitle>
        <CardDescription>
          Hassas veri yerel modelde çalışır; bulut kullanımı sizin onayınıza bağlıdır.
        </CardDescription>
      </CardHeader>
      <div className="space-y-4">
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground">Model sınıfı</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(['yerel', 'bulut'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setForm({ ...form, model: m })}
                className={`p-3 rounded-mobi-sm border ${
                  form.model === m
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border bg-card text-foreground hover:bg-muted'
                } transition-colors`}
              >
                <div className="font-medium">{m === 'yerel' ? 'Yerel model' : 'Bulut model'}</div>
                <div className="text-xs text-muted-foreground">
                  {m === 'yerel'
                    ? 'Hassas veri yerelde; dış istek yok.'
                    : 'Buluta gider; sizin onayınız gerekir.'}
                </div>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mobi-label block mb-1 text-muted-foreground flex justify-between">
            <span>Yaratıcılık (sıcaklık)</span>
            <span className="text-xs text-muted-foreground">{form.temperature.toFixed(1)}</span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={form.temperature}
            onChange={(e) => setForm({ ...form, temperature: parseFloat(e.target.value) })}
            className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-primary"
          />
        </div>
      </div>
      <CardFooter className="pt-6 flex justify-between items-center">
        <Button variant="outline" onClick={prev} className="px-4 py-2">
          <ArrowLeft className="h-4 w-4 mr-2" /> Önceki
        </Button>
        <Button onClick={next} className="px-4 py-2">
          Test adımına geç <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </CardContent>
  )
}

/* ---------- 6. Test ---------- */
function TestStep({ prev, next, form, setForm }: { prev: () => void; next: () => void; form: any; setForm: any }) {
  return (
    <CardContent className="pt-6 space-y-5">
      <CardHeader>
        <CardTitle className="text-base">Test</CardTitle>
        <CardDescription>
          Ajanın bir test senaryosunu çalıştırın ve sonucu onaylayın.
        </CardDescription>
      </CardHeader>
      <div className="space-y-4">
        <div className="rounded-mobi-sm border border-border bg-card p-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Test senaryosu</div>
          <p className="text-sm text-foreground mb-3">
            '{form.name}' — '{form.workflow}' akışında '{form.nextStep}' adımını simulate et.
          </p>
          <div className="flex items-center gap-3">
            <Badge variant={form.testPassed ? 'success' : 'secondary'} className="text-xs">
              {form.testPassed ? 'Test geçti' : 'Test çalıştırılmadı'}
            </Badge>
            <Button
              onClick={() => setForm({ ...form, testPassed: true })}
              disabled={form.testPassed}
              size="sm"
              className="px-3 py-1.5"
            >
              <Play className="h-4 w-4 mr-2" /> Testi çalıştır
            </Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Test, gerçek bir işlem yapmaz; yalnızca davranışı simulate eder ve sonucu kaydeder.
        </p>
      </div>
      <CardFooter className="pt-6 flex justify-between items-center">
        <Button variant="outline" onClick={prev} className="px-4 py-2">
          <ArrowLeft className="h-4 w-4 mr-2" /> Önceki
        </Button>
        <Button onClick={next} disabled={!form.testPassed} className="px-4 py-2">
          Yayın öncesi incelemeye geç <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </CardContent>
  )
}

/* ---------- 7. Yayın öncesi inceleme ---------- */
function IncelemeStep({ prev, next, form }: { prev: () => void; next: () => void; form: any }) {
  const selectedIntegrations = INTEGRATIONS.filter((i) => form.integrations.includes(i.id))
  return (
    <CardContent className="pt-6 space-y-4">
      <CardHeader>
        <CardTitle className="text-base">Yayın öncesi inceleme</CardTitle>
        <CardDescription>
          Aşağıdaki özeti doğruladıktan sonra sürümü yayınlayabilirsiniz.
        </CardDescription>
      </CardHeader>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Tür</div>
            <div className="text-sm text-foreground">{ORG_ROLE_LABELS[form.orgRole]}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Ad</div>
            <div className="text-sm text-foreground">{form.name}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Görev</div>
            <div className="text-sm text-foreground">{form.role}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Model</div>
            <div className="text-sm text-foreground">{form.model === 'yerel' ? 'Yerel' : 'Bulut'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">İnsan onayı</div>
            <div className="text-sm text-foreground">{form.needsApproval ? 'Gerekli' : 'Gerekli değil'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Test sonucu</div>
            <div className={`text-sm font-medium ${form.testPassed ? 'text-success' : 'text-destructive'}`}>
              {form.testPassed ? 'Geçti' : 'Geçmedi'}
            </div>
          </div>
        </div>
        <div>
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Entegrasyonlar</div>
          <div className="flex flex-wrap gap-2">
            {selectedIntegrations.length === 0 ? (
              <span className="text-xs text-muted-foreground">Seçilmedi</span>
            ) : (
              selectedIntegrations.map((i) => (
                <Badge key={i.id} variant="secondary" className="text-xs">
                  {i.name}
                </Badge>
              ))
            )}
          </div>
        </div>
        <div className="rounded-mobi-sm border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium mb-1">Dikkat:</p>
          <p className="text-xs">
            Yayınlandıktan sonra bu ajan seçtiğiniz işletme için görünür olur. Gerçek işlem
            yürütmez; onay gereken işlemler insana gider.
          </p>
        </div>
      </div>
      <CardFooter className="pt-6 flex justify-between items-center">
        <Button variant="outline" onClick={prev} className="px-4 py-2">
          <ArrowLeft className="h-4 w-4 mr-2" /> Önceki
        </Button>
        <Button onClick={next} disabled={!form.testPassed} className="px-4 py-2">
          Sürüm ve yayına geç <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </CardContent>
  )
}

/* ---------- 8. Sürüm ve yayın ---------- */
function YayinStep({ form }: { form: any }) {
  return (
    <CardContent className="pt-6 space-y-5">
      <CardHeader>
        <CardTitle className="text-base">Sürüm ve yayın</CardTitle>
        <CardDescription>
          Ajanı sürümleyip işletmenize kaydedin.
        </CardDescription>
      </CardHeader>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Sürüm</div>
            <div className="text-sm font-mono text-foreground">v1.0.0</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Durum</div>
            <Badge variant="success" className="text-xs">Yayında</Badge>
          </div>
        </div>
        <div className="rounded-mobi-sm border border-success/20 bg-success/5 p-4 text-sm text-success/90">
          <p className="font-medium mb-1">
            '{form.name}' başarıyla yayınlandı (demo).
          </p>
          <p className="text-xs text-success/80">
            Bu bir demo kaydıdır; gerçek bir Hermes ajanı oluşturulmadı. Gerçek kurulumda sürüm,
            PDP kaydı ve dağıtım burada yapılır.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="outline" onClick={() => {}} className="flex-1">
            <Eye className="h-4 w-4 mr-2" /> Ajanı görüntüle
          </Button>
          <Button variant="outline" onClick={() => {}} className="flex-1">
            <Users className="h-4 w-4 mr-2" /> Yeni ajan ekle
          </Button>
        </div>
      </div>
    </CardContent>
  )
}
