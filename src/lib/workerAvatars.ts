import bossImg from '@/assets/images/agent_boss_yonetici_1797844812118.jpg'
import danismanImg from '@/assets/images/agent_danisman_1797844812330.jpg'
import satisImg from '@/assets/images/agent_satis_1797844814694.jpg'
import musteriImg from '@/assets/images/agent_musteri_1797844815442.jpg'
import uretimImg from '@/assets/images/agent_uretim_1797844815157.jpg'
import finansImg from '@/assets/images/agent_finans_1797844814296.jpg'

export interface WorkerVisual {
  src: string
  shortName: string
  imgClassName: string
  scrimClassName: string
}

const DEFAULT_VISUAL: WorkerVisual = {
  src: bossImg,
  shortName: 'AI Çalışan',
  imgClassName: 'object-cover object-top scale-105',
  scrimClassName: 'from-black/15 via-transparent to-black/30',
}

/**
 * AI çalışan portre eşlemesi.
 * İlk 6 çalışma alanı için özel üretilmiş stüdyo portreleri kullanılır;
 * kalan 3 uzmanlık rolü aynı fotoğraf serisinin aynalanmış ve renk derecelendirilmiş
 * uyumlu varyasyonlarıyla temsil edilir.
 */
export const WORKER_VISUALS: Record<string, WorkerVisual> = {
  'w-1': {
    src: bossImg,
    shortName: 'Yönetici',
    imgClassName: 'object-cover object-top scale-[1.08]',
    scrimClassName: 'from-amber-950/10 via-transparent to-black/30',
  },
  'w-2': {
    src: danismanImg,
    shortName: 'Danışman',
    imgClassName: 'object-cover object-top scale-[1.12]',
    scrimClassName: 'from-black/15 via-transparent to-black/25',
  },
  'w-3': {
    src: finansImg,
    shortName: 'Satış',
    imgClassName: 'object-cover object-top scale-[1.10]',
    scrimClassName: 'from-black/10 via-transparent to-black/25',
  },
  'w-4': {
    src: musteriImg,
    shortName: 'Müşteri İlişkileri',
    imgClassName: 'object-cover object-top scale-[1.12] brightness-[0.84] contrast-110',
    scrimClassName: 'from-black/20 via-black/10 to-black/35',
  },
  'w-5': {
    src: uretimImg,
    shortName: 'Üretim Planlama',
    imgClassName: 'object-cover object-top scale-[1.12] brightness-[0.86] contrast-110',
    scrimClassName: 'from-black/20 via-black/10 to-black/35',
  },
  'w-6': {
    src: satisImg,
    shortName: 'Finans',
    imgClassName: 'object-cover object-top scale-[1.12] brightness-[0.84] contrast-110',
    scrimClassName: 'from-black/20 via-black/10 to-black/35',
  },
  'w-7': {
    src: danismanImg,
    shortName: 'Satın Alma',
    imgClassName: 'object-cover object-top -scale-x-[1.18] scale-y-[1.18] sepia-[0.18] brightness-[0.92]',
    scrimClassName: 'from-amber-950/20 via-transparent to-black/35',
  },
  'w-8': {
    src: musteriImg,
    shortName: 'Pazarlama',
    imgClassName: 'object-cover object-top -scale-x-[1.18] scale-y-[1.18] grayscale-[0.45] brightness-[0.86] contrast-110',
    scrimClassName: 'from-stone-900/20 via-transparent to-black/35',
  },
  'w-9': {
    src: finansImg,
    shortName: 'Raporlama',
    imgClassName: 'object-cover object-top -scale-x-[1.18] scale-y-[1.18] grayscale-[0.65] brightness-[0.9] contrast-110',
    scrimClassName: 'from-slate-900/20 via-transparent to-black/30',
  },
}

export function getWorkerVisual(workerId: string, fallbackName?: string): WorkerVisual {
  return (
    WORKER_VISUALS[workerId] ?? {
      ...DEFAULT_VISUAL,
      shortName: fallbackName ?? DEFAULT_VISUAL.shortName,
    }
  )
}
