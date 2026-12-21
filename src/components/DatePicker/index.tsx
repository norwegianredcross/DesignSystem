import React, { useState, useMemo, useCallback, useEffect, useId, useRef, forwardRef } from 'react';
import { Button as DigDirButton } from '@digdir/designsystemet-react';
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  addMonths, subMonths, isSameMonth, isSameDay, isToday, addDays,
  isValid, setDate, getDaysInMonth,
} from 'date-fns';
import { nb, enGB } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import { ChevronLeftIcon } from '../../assets/images/ChevronLeftIcon';
import { ChevronRightIcon } from '../../assets/images/ChevronRightIcon';

import './date-picker.css';
import { nativeCalendar, type CalendarDay } from './nativeCalendar';
import type { DefaultProps } from '../../types';
import type { MergeRight } from '../../utilities';
import { useLanguageOptional } from '../../context/LanguageContext';

/** Native form mode. The consumer renders the requested month and validates submitted dates. */
export interface ServerCalendar extends Pick<React.InputHTMLAttributes<HTMLInputElement>,
  'required' | 'disabled' | 'aria-invalid' | 'aria-describedby'> {
  /** Displayed month as YYYY-MM, independent of timezone. */
  month: string;
  /** Name of the submitted YYYY-MM-DD value. Use a unique name per calendar in a form. */
  name: string;
  /** Initial selection, also restored by native form reset. */
  defaultValue?: string;
  /** GET endpoint that echoes month and selection. Place the primary submit before the calendar in the form. */
  navigation?: { action: string; monthName?: string };
  /** Associate controls with a form outside the calendar. */
  form?: string;
  /** Optional server-provided YYYY-MM-DD for today's marker. */
  today?: string;
}

export type DatePickerProps = MergeRight<
  React.HTMLAttributes<HTMLDivElement>,
  DefaultProps & {
    /** Måneden kalenderen åpner på når ingen dato er valgt. */
    initialDate?: Date;
    /** Server-rendered calendar with native selection and optional GET navigation. Overrides Date-based display props. */
    serverCalendar?: ServerCalendar;
    /** Valgt dato. Utheves i kalenderen. */
    selectedDate?: Date | null;
    /** Kalles ved valg i callback-modus (uten serverCalendar), med nettleserlokal Date. */
    onDateSelect?: (date: Date) => void;
  }
>;

const generateCalendarDays = (date: Date, locale: Locale): Date[] => {
  const monthStart = startOfMonth(date);
  const startDate = startOfWeek(monthStart, { locale });
  // A fixed six-week grid can add an entire week from the next month.
  const endDate = endOfWeek(endOfMonth(date), { locale });
  return eachDayOfInterval({ start: startDate, end: endDate });
};

const capitalizeFirstLetter = (string: string): string => {
  if (!string) return string;
  return string.charAt(0).toUpperCase() + string.slice(1);
};

const clampIntoMonth = (day: Date, monthDate: Date): Date => {
  const wanted = Math.min(day.getDate(), getDaysInMonth(monthDate));
  return setDate(startOfMonth(monthDate), wanted);
};

/**
 * DatePicker-komponent for å velge en dato fra en kalender.
 * serverCalendar bruker native radiofelt og vanlig skjemainnsending.
 * Callback-modus følger ARIA-grid-mønsteret: ett tabstopp, piltaster mellom
 * dager (på tvers av måneder), Home/End til start/slutt av uken og
 * PageUp/PageDown mellom måneder.
 */
export const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>((props, ref) => {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  // Native form controls must survive hydration. Callback mode needs the browser's local date.
  return props.serverCalendar || ready ? <Calendar {...props} ref={ref} /> : null;
});

const Calendar = forwardRef<HTMLDivElement, DatePickerProps>(({
  initialDate = new Date(),
  serverCalendar,
  selectedDate = null,
  onDateSelect,
  'data-color': dataColor,
  'data-size': dataSize,
  className,
  ...rest
}, ref) => {
  const { t, language } = useLanguageOptional();
  // Use en-GB to keep Monday as the first day in both languages.
  const locale = language === 'EN' ? enGB : nb;

  const native = serverCalendar
    ? nativeCalendar(serverCalendar.month, language, serverCalendar.defaultValue, serverCalendar.today)
    : undefined;
  if (serverCalendar && !serverCalendar.name.trim()) {
    throw new Error('DatePicker serverCalendar requires a non-empty field name.');
  }
  const fieldProps = serverCalendar && {
    name: serverCalendar.name, form: serverCalendar.form,
    required: serverCalendar.required, disabled: serverCalendar.disabled,
    'aria-invalid': serverCalendar['aria-invalid'],
    'aria-describedby': serverCalendar['aria-describedby'],
  };
  const initialFocus = selectedDate && isValid(selectedDate)
    ? selectedDate
    : isValid(initialDate) ? initialDate : new Date();
  const [currentMonthDate, setCurrentMonthDate] = useState(() => startOfMonth(initialFocus));


  const [focusedDate, setFocusedDate] = useState<Date>(initialFocus);
  const gridRef = useRef<HTMLTableElement>(null);
  const shouldFocusCell = useRef(false);

  useEffect(() => {
    if (!serverCalendar && selectedDate && isValid(selectedDate)) {
      setFocusedDate(selectedDate);
      const selectedMonthStart = startOfMonth(selectedDate);
      setCurrentMonthDate((prev) =>
        isSameMonth(selectedMonthStart, prev) ? prev : selectedMonthStart,
      );
    }
  }, [selectedDate, serverCalendar]);

  useEffect(() => {
    if (!shouldFocusCell.current) return;
    shouldFocusCell.current = false;
    const cell = gridRef.current?.querySelector<HTMLElement>(
      `[data-date="${format(focusedDate, 'yyyy-MM-dd')}"]`,
    );
    cell?.focus();
  }, [focusedDate, currentMonthDate]);

  const calendarWeeks = useMemo(() => {
    if (native) return native.weeks;
    const days = generateCalendarDays(currentMonthDate, locale);
    const weeks: CalendarDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7).map(date => ({
        date, value: format(date, 'yyyy-MM-dd'), label: format(date, 'PPP', {locale}),
        number: format(date, 'd'), inMonth: isSameMonth(date, currentMonthDate), today: isToday(date),
      })));
    }
    return weeks;
  }, [native, currentMonthDate, locale]);

  const dayNames = useMemo(() => {
    const firstDayOfWeek = startOfWeek(new Date(2024, 0, 1), { locale });
    return Array.from({ length: 7 }).map((_, i) => {
      const dayName = format(addDays(firstDayOfWeek, i), 'EEEEEE', { locale });
      return { short: capitalizeFirstLetter(dayName), full: format(addDays(firstDayOfWeek, i), 'EEEE', { locale }) };
    });
  }, [locale]);

  const handlePrevMonth = useCallback(() => {
    setCurrentMonthDate((prevDate) => {
      const next = startOfMonth(subMonths(prevDate, 1));
      setFocusedDate((prevFocus) => clampIntoMonth(prevFocus, next));
      return next;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentMonthDate((prevDate) => {
      const next = startOfMonth(addMonths(prevDate, 1));
      setFocusedDate((prevFocus) => clampIntoMonth(prevFocus, next));
      return next;
    });
  }, []);

  const handleDateClick = useCallback(
    (day: Date) => {
      setFocusedDate(day);
      onDateSelect?.(day);
    },
    [onDateSelect],
  );

  const moveFocus = useCallback((target: Date) => {
    shouldFocusCell.current = true;
    setFocusedDate(target);
    setCurrentMonthDate((prev) =>
      isSameMonth(target, prev) ? prev : startOfMonth(target),
    );
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLTableCellElement>, day: Date) => {
      switch (event.key) {
        case 'Enter':
        case ' ':
          event.preventDefault();
          handleDateClick(day);
          return;
        case 'ArrowLeft':
          event.preventDefault();
          moveFocus(addDays(day, -1));
          return;
        case 'ArrowRight':
          event.preventDefault();
          moveFocus(addDays(day, 1));
          return;
        case 'ArrowUp':
          event.preventDefault();
          moveFocus(addDays(day, -7));
          return;
        case 'ArrowDown':
          event.preventDefault();
          moveFocus(addDays(day, 7));
          return;
        case 'Home':
          event.preventDefault();
          moveFocus(startOfWeek(day, { locale }));
          return;
        case 'End':
          event.preventDefault();
          moveFocus(endOfWeek(day, { locale }));
          return;
        case 'PageUp':
          event.preventDefault();
          moveFocus(clampIntoMonth(day, subMonths(day, event.shiftKey ? 12 : 1)));
          return;
        case 'PageDown':
          event.preventDefault();
          moveFocus(clampIntoMonth(day, addMonths(day, event.shiftKey ? 12 : 1)));
          return;
      }
    },
    [handleDateClick, moveFocus, locale],
  );

  const monthName = format(currentMonthDate, 'MMMM', { locale });
  const year = format(currentMonthDate, 'yyyy', { locale });
  const monthYearHeader = native ? capitalizeFirstLetter(native.monthLabel) : `${capitalizeFirstLetter(monthName)} ${year}`;
  const headerId = useId();

  // The displayed month must contain the grid's single tab stop.
  const focusableDate = isSameMonth(focusedDate, currentMonthDate)
    ? focusedDate
    : clampIntoMonth(focusedDate, currentMonthDate);

  return (
    <div
      {...rest}
      ref={ref}
      className={['rk-date-picker', className].filter(Boolean).join(' ')}
      data-color={dataColor}
      data-size={dataSize}
    >
      <div className="rk-date-picker__header">
        <span className="rk-date-picker__title" id={headerId} aria-live="polite">
          {monthYearHeader}
        </span>
        {(!serverCalendar || serverCalendar.navigation) && <div className="rk-date-picker__nav">
          {([-1, 1] as const).map(direction => (
            <DigDirButton key={direction} variant="tertiary" icon
              type={serverCalendar ? 'submit' : 'button'}
              form={serverCalendar?.form}
              formAction={serverCalendar?.navigation?.action}
              formMethod={serverCalendar ? 'get' : undefined}
              formNoValidate={serverCalendar ? true : undefined}
              name={serverCalendar ? (serverCalendar.navigation?.monthName ?? 'month') : undefined}
              value={native ? (direction < 0 ? native.previousMonth : native.nextMonth) : undefined}
              disabled={serverCalendar?.disabled || (native ? !(direction < 0 ? native.previousMonth : native.nextMonth) : false)}
              onClick={serverCalendar ? undefined : direction < 0 ? handlePrevMonth : handleNextMonth}
              aria-label={t(direction < 0 ? 'datePicker.previousMonth' : 'datePicker.nextMonth')}
            >
              {direction < 0 ? <ChevronLeftIcon /> : <ChevronRightIcon />}
            </DigDirButton>
          ))}
        </div>}
      </div>

      <div className="rk-date-picker__viewport">
      <table role={serverCalendar ? undefined : "grid"} aria-labelledby={headerId} className="rk-date-picker__grid" ref={gridRef}>
        <thead><tr className="rk-date-picker__row">
          {dayNames.map((dayName) => (
            <th key={dayName.full} scope="col" aria-label={dayName.full} className="rk-date-picker__weekday">
              {dayName.short}
            </th>
          ))}
        </tr></thead>

        <tbody>{calendarWeeks.map((week, weekIndex) => (
          <tr className="rk-date-picker__row" key={week[0]?.value ?? weekIndex}>
            {week.map((day) => {
              const isCurrentMonth = day.inMonth;
              const date = day.date;
              const isSelectedDay =
                date && selectedDate && isValid(selectedDate) && isSameDay(date, selectedDate);
              const isTodayDate = day.today;
              const isFocusable = date && isCurrentMonth && isSameDay(date, focusableDate);

              // Days outside the current month are for reference only.
              return (
                <td
                  key={day.value}
                  role={serverCalendar ? undefined : "gridcell"}
                  className="rk-date-picker__day"
                  data-date={day.value}
                  data-outside={!isCurrentMonth || undefined}
                  data-selected={isSelectedDay || undefined}
                  onClick={date && isCurrentMonth ? () => handleDateClick(date) : undefined}
                  onKeyDown={date && isCurrentMonth ? (e) => handleKeyDown(e, date) : undefined}
                  tabIndex={!serverCalendar && isCurrentMonth ? (isFocusable ? 0 : -1) : undefined}
                  aria-selected={!serverCalendar && isCurrentMonth ? Boolean(isSelectedDay) : undefined}
                  aria-disabled={!serverCalendar && !isCurrentMonth || undefined}
                  aria-current={isTodayDate ? 'date' : undefined}
                  aria-label={serverCalendar ? undefined : day.label}
                >
                  {serverCalendar && isCurrentMonth ? <label className="rk-date-picker__native-day">
                    <input type="radio" {...fieldProps}
                      value={day.value}
                      defaultChecked={native?.selection?.value === day.value}
                      aria-label={day.label} />
                    <span className="rk-date-picker__day-number">{day.number}</span>
                  </label> : <span className="rk-date-picker__day-number">{day.number}</span>}
                </td>
              );
            })}
          </tr>
        ))}</tbody>
      </table>
      </div>
      {native?.selection && !native.selection.inMonth && (
        <label>
          <input type="radio" {...fieldProps} value={native.selection.value} defaultChecked />
          {native.selection.label}
        </label>
      )}
    </div>
  );
});

Calendar.displayName = 'Calendar';
DatePicker.displayName = 'DatePicker';
