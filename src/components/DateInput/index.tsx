import React, {
  forwardRef,
  InputHTMLAttributes,
  useState,
  useEffect,
  useCallback,
  useId,
  useRef,
} from "react";
import { isValid, parse } from "date-fns";
import "./date-input.css";
import type { DefaultProps, LabelRequired } from "../../types";
import type { MergeRight } from "../../utilities";
import { useLanguageOptional } from "../../context/LanguageContext";

export type DateInputProps = MergeRight<
  DefaultProps,
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    | "prefix"
    | "suffix"
    | "label"
    | "aria-label"
    | "aria-labelledby"
    | "type"
    | "inputMode"
    | "pattern"
    | "maxLength"
    | "value"
    | "defaultValue"
    | "onChange"
  > & {
    /** Ikon som vises til høyre i feltet, f.eks. et kalenderikon. */
    suffixIcon?: React.ReactNode;
    /** Klikk-håndterer for suffiks-knappen. Gjør knappen fokuserbar. */
    onSuffixClick?: React.MouseEventHandler<HTMLButtonElement>;
    /** Klasse for den ytre wrapperen. */
    className?: string;
    /** Klasse for input-wrapperen. */
    inputWrapperClassName?: string;
    /** Klasse for selve input-elementet. */
    inputClassName?: string;
    /** Beskrivende hjelpetekst under etiketten. */
    description?: React.ReactNode;
    /** Feilmelding. Styrer også aria-invalid og feilstiler. */
    error?: React.ReactNode;
    value?: string | null;
    defaultValue?: string | null;
    /** Kalles med den ekte input-hendelsen og feltets verdi. Delvise endringer bevares. */
    onChange?: (
      event: React.ChangeEvent<HTMLInputElement>,
      formattedValue: string,
    ) => void;
    /**
     * Kalles når gyldigheten endres. `true`/`false` når datoen er komplett
     * (åtte sifre), `false` ved blur med ufullstendig dato, `null` når feltet
     * er tomt eller under utfylling. Umulige datoer (31.02, skuddårsbrudd)
     * gir `false`.
     */
    onValidationChange?: (valid: boolean | null, formattedValue: string) => void;
  } & LabelRequired
>;

const formatNorwegianDate = (digits: string): string => {
  const d = digits.slice(0, 2);
  const m = digits.slice(2, 4);
  const y = digits.slice(4, 8);
  if (digits.length > 4) return `${d}.${m}.${y}`;
  if (digits.length > 2) return `${d}.${m}`;
  if (digits.length > 0) return d;
  return "";
};

const getDigits = (value: string | null | undefined): string => {
  return (value || "").replace(/\D/g, "").slice(0, 8);
};

// Wait until blur to report a partial date as invalid.
const computeValidity = (value: string): boolean | null => {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(value)) return value.length < 10 ? null : false;
  return isValid(parse(value, "dd.MM.yyyy", new Date()));
};

/**
 * DateInput-komponent for inntasting av datoer i norsk format (dd.mm.åååå).
 * Håndterer automatisk formatering og validering av datoer.
 */
export const DateInput = forwardRef<HTMLInputElement, DateInputProps>(
  (props, ref) => {
    const { t } = useLanguageOptional();

    const {
      label,
      suffixIcon,
      onSuffixClick,
      className,
      inputWrapperClassName,
      inputClassName,
      value: controlledValue,
      defaultValue,
      onChange: onChangeProp,
      onValidationChange,
      readOnly,
      placeholder = "dd.mm.åååå",
      id,
      name,
      form,
      required,
      disabled,
      onClick,
      onFocus,
      onBlur,
      autoComplete = "off",
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledby,
      "aria-describedby": ariaDescribedBy,
      description,
      error,
      "data-color": dataColor,
      "data-size": dataSize,
      ...rest
    } = props;

    const isControlled = controlledValue !== undefined;
    const internalInputRef = useRef<HTMLInputElement>(null);
    React.useImperativeHandle(
      ref,
      () => internalInputRef.current as HTMLInputElement,
    );

    const lastReportedValidity = useRef<boolean | null>(null);
    const reportValidity = useCallback(
      (valid: boolean | null, formatted: string) => {
        if (valid === lastReportedValidity.current) return;
        lastReportedValidity.current = valid;
        onValidationChange?.(valid, formatted);
      },
      [onValidationChange],
    );

    const getFormattedValue = useCallback(
      (val: string | null | undefined) =>
        val && /^\d{1,8}$/.test(val) ? formatNorwegianDate(val) : (val ?? ""),
      [],
    );

    const [displayValue, setDisplayValue] = useState(() =>
      getFormattedValue(controlledValue ?? defaultValue),
    );

    useEffect(() => {
      // Reformatting an edit echoed by the parent can move the caret.
      if (isControlled && controlledValue !== displayValue) {
        const formattedPropValue = getFormattedValue(controlledValue);
        if (formattedPropValue !== displayValue) {
          setDisplayValue(formattedPropValue);
          if (
            internalInputRef.current &&
            internalInputRef.current.value !== formattedPropValue
          ) {
            internalInputRef.current.value = formattedPropValue;
          }
        }
      }
    }, [controlledValue, isControlled, displayValue, getFormattedValue]);


    // Wait for the browser to finish or cancel the form reset before updating uncontrolled input.
    useEffect(() => {
      const input = internalInputRef.current;
      const owner = input?.form;
      if (isControlled || !input || !owner) return;
      const handleReset = (event: Event) => {
        queueMicrotask(() => {
          if (internalInputRef.current !== input || !input.isConnected || event.defaultPrevented) return;
          const value = getFormattedValue(defaultValue);
          input.value = value;
          setDisplayValue(value);
          reportValidity(value ? computeValidity(value) : null, value);
        });
      };
      owner.addEventListener('reset', handleReset);
      return () => {
        owner.removeEventListener('reset', handleReset);
      };
    }, [isControlled, form, defaultValue, getFormattedValue, reportValidity]);

    const handleInputChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const input = event.target;
        const rawValue = input.value;
        const atEnd = input.selectionStart === rawValue.length;
        // Reformatting a middle edit can shift digits from one date part to another.
        const appendedDigits = rawValue.startsWith(displayValue)
          ? rawValue.slice(displayValue.length)
          : '';
        const appendToFormattedPrefix =
          atEnd && /^\d+$/.test(appendedDigits) &&
          displayValue === formatNorwegianDate(getDigits(displayValue));
        const completeDigitsInserted =
          atEnd && /^\d{8}$/.test(rawValue) &&
          (event.nativeEvent as InputEvent).inputType?.startsWith('insert');
        const value = appendToFormattedPrefix || completeDigitsInserted
          ? formatNorwegianDate(getDigits(rawValue))
          : rawValue;

        setDisplayValue(value);
        if (value !== rawValue) {
          input.value = value;
          input.setSelectionRange(value.length, value.length);
        }
        if (value !== displayValue || isControlled) {
          onChangeProp?.(event, value);
        }
        reportValidity(computeValidity(value), value);
      },
      [displayValue, isControlled, onChangeProp, reportValidity],
    );

    const handleBlur = useCallback(
      (event: React.FocusEvent<HTMLInputElement>) => {
        const value = event.target.value;
        reportValidity(value ? (computeValidity(value) ?? false) : null, value);
        onBlur?.(event);
      },
      [onBlur, reportValidity],
    );

    const fieldsetClasses = ['rk-date-input', className].filter(Boolean).join(' ');
    const wrapperClasses = ['rk-date-input__input-wrapper', inputWrapperClassName].filter(Boolean).join(' ');
    const inputClasses = inputClassName || undefined;

    if (import.meta.env.DEV && !label && !ariaLabel && !ariaLabelledby) {
      console.warn('Advarsel: DateInput-komponenten bør ha label, aria-label, eller aria-labelledby for tilgjengelighet.');
    }
    // Reusing an external aria-labelledby value for the internal label can create duplicate IDs.
    const autoId = useId();
    const inputId = id ?? `dateinput${autoId}`;
    // Rich text labels need the same input association as plain text.
    const labelId = label ? `${inputId}-label` : undefined;
    const descriptionId = description ? `${inputId}-desc` : undefined;
    const errorId = error ? `${inputId}-err` : undefined;
    const describedByIds = [...new Set(
      [descriptionId, errorId, ariaDescribedBy].filter(Boolean).join(' ').split(/\s+/).filter(Boolean),
    )].join(' ') || undefined;
    const labelledBy = ariaLabelledby ?? labelId;

    return (
      <div 
        className={fieldsetClasses}
        data-color={dataColor}
        data-size={dataSize}
      >
        {label ? (
          <label id={labelId} htmlFor={inputId}>
            {label}
          </label>
        ) : null}

        {description && (
          <p id={descriptionId} className="rk-date-input__description">
            {description}
          </p>
        )}

        <div className={wrapperClasses}>
          <input
            ref={internalInputRef}
            type="text"
            inputMode="text"
            pattern="\d{2}\.\d{2}\.\d{4}"
            maxLength={10}
            value={displayValue}
            readOnly={readOnly}
            placeholder={placeholder}
            id={inputId}
            name={name}
            form={form}
            required={required}
            disabled={disabled}
            onClick={onClick}
            onChange={handleInputChange}
            onFocus={onFocus}
            onBlur={handleBlur}
            autoComplete={autoComplete}
            aria-label={ariaLabel}
            aria-labelledby={labelledBy}
            aria-describedby={describedByIds}
            aria-invalid={!!error}
            className={inputClasses}
            {...rest}
          />
          {suffixIcon && (
            <DateInputSuffix interactive={Boolean(onSuffixClick)}>
              <button
                type="button"
                className="rk-date-input__suffix-button"
                onClick={!disabled && !readOnly ? onSuffixClick : undefined}
                tabIndex={onSuffixClick && !disabled && !readOnly ? 0 : -1}
                aria-hidden={!onSuffixClick}
                disabled={disabled || readOnly}
                aria-label={onSuffixClick ? t('dateInput.openDatePicker') : undefined}
              >
                {suffixIcon}
              </button>
            </DateInputSuffix>
          )}
        </div>

        {error && (
          <p id={errorId} className="rk-date-input__error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);

DateInput.displayName = 'DateInput';


// Mount the action separately so hydration preserves text entered before scripts load.
function DateInputSuffix({ interactive, children }: { interactive: boolean; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return interactive && !ready ? null : <>{children}</>;
}
