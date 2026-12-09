import {
  endOfDay,
  endOfMonth,
  endOfYear,
  format,
  parse,
  startOfDay,
  startOfMonth,
  startOfYear
} from 'date-fns'
import { ru } from 'date-fns/locale'

export type ReportPeriodPreset = 'day' | 'month' | 'year' | 'custom'

export type ReportDateRange = {
  start: Date
  end: Date
}

/** Строка yyyy-MM-dd в локальную дату (без сдвига из-за UTC) */
export function parseReportDate(value?: string): Date | null {
  if (!value) {
    return null
  }

  const parsed = parse(value, 'yyyy-MM-dd', new Date())

  if (Number.isNaN(parsed.getTime())) {
    return null
  }

  return parsed
}

function resolveDate(value?: Date | string): Date | null {
  if (!value) {
    return null
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  return parseReportDate(value)
}

/** Дата в формате поля yyyy-MM-dd */
export function formatReportDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

/** Диапазон дат для пресета отчёта. Для дня, месяца и года якорь — customStart */
export function getReportDateRange(
  preset: ReportPeriodPreset,
  customStart?: Date | string,
  customEnd?: Date | string
): ReportDateRange {
  const now = new Date()
  const anchor = resolveDate(customStart) ?? now

  switch (preset) {
    case 'day':
      return { start: startOfDay(anchor), end: endOfDay(anchor) }
    case 'month':
      return { start: startOfMonth(anchor), end: endOfMonth(anchor) }
    case 'year':
      return { start: startOfYear(anchor), end: endOfYear(anchor) }
    case 'custom': {
      const start = startOfDay(anchor)
      const endAnchor = resolveDate(customEnd) ?? anchor
      const end = endOfDay(endAnchor < start ? start : endAnchor)

      return { start, end }
    }
    default: {
      const unknown: never = preset
      return unknown
    }
  }
}

/** yyyy-MM-dd для запросов к API */
export function formatReportDateRange(range: ReportDateRange): { dateFrom: string; dateTo: string } {
  return {
    dateFrom: formatReportDate(range.start),
    dateTo: formatReportDate(range.end)
  }
}

export const REPORT_PERIOD_LABELS: Record<ReportPeriodPreset, string> = {
  day: 'День',
  month: 'Месяц',
  year: 'Год',
  custom: 'Период'
}

/** Подпись выбранного периода: конкретный день, месяц, год или интервал */
export function describeReportPeriod(
  period: ReportPeriodPreset,
  customStart?: string,
  customEnd?: string
): string {
  const range = getReportDateRange(period, customStart, customEnd)

  switch (period) {
    case 'day':
      return format(range.start, 'd MMMM yyyy', { locale: ru })
    case 'month': {
      const label = format(range.start, 'LLLL yyyy', { locale: ru })

      return label.charAt(0).toUpperCase() + label.slice(1)
    }
    case 'year':
      return format(range.start, 'yyyy')
    case 'custom':
      return `${format(range.start, 'dd.MM.yyyy')} — ${format(range.end, 'dd.MM.yyyy')}`
    default: {
      const unknown: never = period
      return unknown
    }
  }
}

/** Начальные даты для режима «Период» */
export function getCustomPeriodDates(
  existing?: { customStart?: string; customEnd?: string }
): { customStart: string; customEnd: string } {
  const now = new Date()
  const monthStart = formatReportDate(startOfMonth(now))
  const monthEnd = formatReportDate(endOfMonth(now))

  return {
    customStart: existing?.customStart || monthStart,
    customEnd: existing?.customEnd || monthEnd
  }
}
