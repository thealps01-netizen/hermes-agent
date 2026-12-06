import { isBundledLocale, useI18n } from '@/i18n'
import type { BundledLocale } from '@/i18n/types'

interface StatusBarCopy {
  collapse: string
  open: string
  /** The rail's system corner (`--portal-status-corner`). */
  system: string
}

const copy = {
  en: { collapse: 'Collapse status bar', open: 'Open status bar', system: 'System status' },
  fr: { collapse: 'Réduire la barre d’état', open: 'Ouvrir la barre d’état', system: 'État du système' },
  de: { collapse: 'Statusleiste einklappen', open: 'Statusleiste öffnen', system: 'Systemstatus' },
  es: { collapse: 'Contraer la barra de estado', open: 'Abrir la barra de estado', system: 'Estado del sistema' },
  ja: { collapse: 'ステータスバーを折りたたむ', open: 'ステータスバーを開く', system: 'システムの状態' },
  zh: { collapse: '收起状态栏', open: '打开状态栏', system: '系统状态' },
  'zh-hant': { collapse: '收合狀態列', open: '開啟狀態列', system: '系統狀態' },
  ru: { collapse: 'Свернуть строку состояния', open: 'Открыть строку состояния', system: 'Состояние системы' },
  ar: { collapse: 'طي شريط الحالة', open: 'فتح شريط الحالة', system: 'حالة النظام' }
} satisfies Record<BundledLocale, StatusBarCopy>

export function usePortalStatusBarCopy(): StatusBarCopy {
  const { locale } = useI18n()

  return isBundledLocale(locale) ? copy[locale] : copy.en
}
