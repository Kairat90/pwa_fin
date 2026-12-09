import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths
} from 'date-fns'
import { ru } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../utils/cn'
import {
  formatReportDate,
  parseReportDate,
  ReportPeriodPreset
} from '../../utils/reportPeriod'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

const MONTH_LABELS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь'
]

const YEAR_PAGE_SIZE = 12

interface ReportPeriodDialogProps {
  mode: ReportPeriodPreset
  customStart?: string
  customEnd?: string
  onClose: () => void
  onApply: (patch: { period: ReportPeriodPreset; customStart: string; customEnd: string }) => void
}

interface CalendarMonthProps {
  month: Date
  onSelect: (day: Date) => void
  isSelected: (day: Date) => boolean
  isInRange?: (day: Date) => boolean
  onPrev?: () => void
  onNext?: () => void
}

/** Сетка одного месяца */
const CalendarMonth: React.FC<CalendarMonthProps> = ({
  month,
  onSelect,
  isSelected,
  isInRange,
  onPrev,
  onNext
}) => {
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })

    return eachDayOfInterval({ start, end })
  }, [month])

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between mb-2">
        {onPrev ? (
          <button
            type="button"
            onClick={onPrev}
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Предыдущий месяц"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        ) : (
          <span className="w-7" />
        )}
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 capitalize">
          {format(month, 'LLLL yyyy', { locale: ru })}
        </span>
        {onNext ? (
          <button
            type="button"
            onClick={onNext}
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Следующий месяц"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <span className="w-7" />
        )}
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {WEEKDAYS.map((label) => (
          <span key={label} className="text-center text-[11px] text-gray-400 py-1">
            {label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day) => {
          const outside = !isSameMonth(day, month)
          const selected = isSelected(day)
          const inRange = Boolean(isInRange?.(day))

          return (
            <button
              key={formatReportDate(day)}
              type="button"
              onClick={() => onSelect(day)}
              className={cn(
                'h-9 rounded-full text-sm transition-colors',
                outside && 'text-gray-300 dark:text-gray-600',
                !outside && !selected && 'text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800',
                inRange && !selected && 'bg-primary-100 dark:bg-primary-900/40',
                isToday(day) && !selected && 'ring-1 ring-primary-400',
                selected && 'bg-primary-600 text-white hover:bg-primary-700'
              )}
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Мини-календарь одного дня */
const DayPicker: React.FC<Pick<ReportPeriodDialogProps, 'customStart' | 'onApply'>> = ({
  customStart,
  onApply
}) => {
  const selected = parseReportDate(customStart)
  const [cursor, setCursor] = useState(startOfMonth(selected ?? new Date()))

  const applyDay = (day: Date) => {
    const value = formatReportDate(day)

    onApply({ period: 'day', customStart: value, customEnd: value })
  }

  return (
    <div>
      <CalendarMonth
        month={cursor}
        onPrev={() => setCursor((current) => subMonths(current, 1))}
        onNext={() => setCursor((current) => addMonths(current, 1))}
        onSelect={applyDay}
        isSelected={(day) => Boolean(selected && isSameDay(day, selected))}
      />
      <button
        type="button"
        onClick={() => applyDay(new Date())}
        className="mt-3 w-full text-sm text-primary-600 dark:text-primary-400 hover:underline"
      >
        Сегодня
      </button>
    </div>
  )
}

/** Месяцы выбранного года и ряд лет */
const MonthPicker: React.FC<Pick<ReportPeriodDialogProps, 'customStart' | 'onApply'>> = ({
  customStart,
  onApply
}) => {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const anchor = parseReportDate(customStart) ?? now
  const [viewYear, setViewYear] = useState(anchor.getFullYear())
  const [yearEnd, setYearEnd] = useState(() => {
    const year = anchor.getFullYear()

    if (year >= currentYear - 5) {
      return currentYear
    }

    return year + 2
  })

  const years = useMemo(() => {
    return Array.from({ length: 6 }, (_, index) => yearEnd - 5 + index)
  }, [yearEnd])
  const activeMonthRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    activeMonthRef.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  const applyMonth = (monthIndex: number) => {
    const monthDate = new Date(viewYear, monthIndex, 1)

    onApply({
      period: 'month',
      customStart: formatReportDate(startOfMonth(monthDate)),
      customEnd: formatReportDate(endOfMonth(monthDate))
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setYearEnd((current) => current - 6)}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0"
          aria-label="Более ранние годы"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="grid flex-1 grid-cols-6 gap-1">
        {years.map((year) => {
          const active = year === viewYear
          const isCurrent = year === currentYear

          return (
            <button
              key={year}
              type="button"
              onClick={() => setViewYear(year)}
              className={cn(
                'px-0 py-1.5 rounded-lg text-xs border transition-colors',
                active
                  ? 'border-primary-500 bg-primary-600 text-white'
                  : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800',
                isCurrent && !active && 'ring-2 ring-primary-400'
              )}
            >
              {year}
            </button>
          )
        })}
        </div>
        <button
          type="button"
          onClick={() => setYearEnd((current) => Math.min(currentYear, current + 6))}
          disabled={yearEnd >= currentYear}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0 disabled:opacity-30"
          aria-label="Более поздние годы"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {MONTH_LABELS.map((label, index) => {
          const selected = viewYear === anchor.getFullYear() && index === anchor.getMonth()
          const isCurrent = viewYear === currentYear && index === currentMonth

          return (
            <button
              key={label}
              ref={selected ? activeMonthRef : undefined}
              type="button"
              onClick={() => applyMonth(index)}
              className={cn(
                'px-1 py-1.5 rounded-xl text-sm border transition-colors',
                selected
                  ? 'border-primary-500 bg-primary-600 text-white'
                  : 'border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800',
                isCurrent && !selected && 'ring-2 ring-primary-400'
              )}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function yearPageEnd(selectedYear: number, currentYear: number): number {
  const clamped = Math.min(selectedYear, currentYear)
  const stepsBack = Math.floor((currentYear - clamped) / YEAR_PAGE_SIZE)

  return currentYear - stepsBack * YEAR_PAGE_SIZE
}

/** Сетка лет, текущий год отмечен */
const YearPicker: React.FC<Pick<ReportPeriodDialogProps, 'customStart' | 'onApply'>> = ({
  customStart,
  onApply
}) => {
  const currentYear = new Date().getFullYear()
  const selectedYear = (parseReportDate(customStart) ?? new Date()).getFullYear()
  const [pageEnd, setPageEnd] = useState(() => yearPageEnd(selectedYear, currentYear))

  const years = Array.from({ length: YEAR_PAGE_SIZE }, (_, index) => pageEnd - YEAR_PAGE_SIZE + 1 + index)

  const applyYear = (year: number) => {
    onApply({
      period: 'year',
      customStart: formatReportDate(new Date(year, 0, 1)),
      customEnd: formatReportDate(new Date(year, 11, 31))
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setPageEnd((current) => current - YEAR_PAGE_SIZE)}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
          aria-label="Более ранние годы"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm text-gray-500">
          {years[0]} — {years[years.length - 1]}
        </span>
        <button
          type="button"
          onClick={() => setPageEnd((current) => Math.min(currentYear, current + YEAR_PAGE_SIZE))}
          disabled={pageEnd >= currentYear}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"
          aria-label="Более поздние годы"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {years.map((year) => {
          const selected = year === selectedYear
          const isCurrent = year === currentYear

          return (
            <button
              key={year}
              type="button"
              onClick={() => applyYear(year)}
              className={cn(
                'px-2 py-2 rounded-xl text-sm border transition-colors',
                selected
                  ? 'border-primary-500 bg-primary-600 text-white'
                  : 'border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800',
                isCurrent && !selected && 'ring-2 ring-primary-400'
              )}
            >
              {year}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Два календаря: дата начала и дата окончания */
const RangePicker: React.FC<
  Pick<ReportPeriodDialogProps, 'customStart' | 'customEnd' | 'onApply'>
> = ({ customStart, customEnd, onApply }) => {
  const parsedStart = parseReportDate(customStart)
  const parsedEnd = parseReportDate(customEnd)
  const initialStart = parsedStart && parsedEnd && parsedEnd < parsedStart ? parsedEnd : parsedStart
  const initialEnd = parsedStart && parsedEnd && parsedEnd < parsedStart ? parsedStart : parsedEnd
  const [draftStart, setDraftStart] = useState<Date | null>(initialStart)
  const [draftEnd, setDraftEnd] = useState<Date | null>(initialEnd)
  const [cursor, setCursor] = useState(startOfMonth(initialStart ?? new Date()))

  const rightMonth = addMonths(cursor, 1)

  const handleSelect = (day: Date) => {
    const picked = startOfDay(day)

    if (!draftStart || draftEnd) {
      setDraftStart(picked)
      setDraftEnd(null)
      return
    }

    if (picked < draftStart) {
      setDraftEnd(draftStart)
      setDraftStart(picked)
      return
    }

    setDraftEnd(picked)
  }

  const inRange = (day: Date) => {
    if (!draftStart || !draftEnd) {
      return false
    }

    return isWithinInterval(day, { start: draftStart, end: draftEnd })
  }

  const isSelected = (day: Date) => {
    if (draftStart && isSameDay(day, draftStart)) {
      return true
    }

    if (draftEnd && isSameDay(day, draftEnd)) {
      return true
    }

    return false
  }

  const applyRange = () => {
    if (!draftStart || !draftEnd) {
      return
    }

    onApply({
      period: 'custom',
      customStart: formatReportDate(draftStart),
      customEnd: formatReportDate(draftEnd)
    })
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        От{' '}
        <span className="font-medium text-gray-900 dark:text-gray-100">
          {draftStart ? format(draftStart, 'dd.MM.yyyy') : '—'}
        </span>
        {'  '}до{' '}
        <span className="font-medium text-gray-900 dark:text-gray-100">
          {draftEnd ? format(draftEnd, 'dd.MM.yyyy') : '—'}
        </span>
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <CalendarMonth
          month={cursor}
          onPrev={() => setCursor((current) => subMonths(current, 1))}
          onSelect={handleSelect}
          isSelected={isSelected}
          isInRange={inRange}
        />
        <CalendarMonth
          month={rightMonth}
          onNext={() => setCursor((current) => addMonths(current, 1))}
          onSelect={handleSelect}
          isSelected={isSelected}
          isInRange={inRange}
        />
      </div>

      <Button type="button" fullWidth onClick={applyRange} disabled={!draftStart || !draftEnd}>
        Применить
      </Button>
    </div>
  )
}

const TITLES: Record<ReportPeriodPreset, string> = {
  day: 'Выбор дня',
  month: 'Выбор месяца',
  year: 'Выбор года',
  custom: 'Период'
}

/** Окно выбора периода отчёта: день, месяц, год или интервал */
export const ReportPeriodDialog: React.FC<ReportPeriodDialogProps> = ({
  mode,
  customStart,
  customEnd,
  onClose,
  onApply
}) => {
  const size = mode === 'custom' ? 'lg' : 'sm'

  const body = (() => {
    switch (mode) {
      case 'day':
        return <DayPicker customStart={customStart} onApply={onApply} />
      case 'month':
        return <MonthPicker customStart={customStart} onApply={onApply} />
      case 'year':
        return <YearPicker customStart={customStart} onApply={onApply} />
      case 'custom':
        return <RangePicker customStart={customStart} customEnd={customEnd} onApply={onApply} />
      default: {
        const unknown: never = mode
        return unknown
      }
    }
  })()

  return (
    <Modal isOpen onClose={onClose} title={TITLES[mode]} size={size}>
      {body}
    </Modal>
  )
}
