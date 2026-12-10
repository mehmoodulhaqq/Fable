
"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = {
  primary:
    "bg-primary text-primary-contrast shadow-sm hover:brightness-110 hover:shadow-md",
  secondary:
    "border border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-raised",
  ghost:
    "text-muted hover:bg-surface-raised hover:text-foreground",
  danger:
    "bg-danger text-danger-contrast shadow-sm hover:brightness-110",
} as const;

const buttonSizes = {
  sm: "min-h-10 px-4 text-sm",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-7 text-base",
} as const;

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex touch-manipulation items-center justify-center gap-2 rounded-xl font-semibold",
        "transition-all duration-200 active:scale-[0.98]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        "disabled:pointer-events-none disabled:opacity-50",
        buttonVariants[variant],
        buttonSizes[size],
        className
      )}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

export interface IconButtonProps extends ComponentProps<"button"> {
  label: string;
}

export function IconButton({
  label,
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "inline-flex size-10 shrink-0 touch-manipulation items-center justify-center rounded-xl",
        "text-muted transition-all duration-200",
        "hover:bg-surface-raised hover:text-foreground",
        "active:scale-95",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  labelClassName?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  className,
  labelClassName,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("grid gap-2", className)}>
      <label
        htmlFor={id}
        className={cn(
          "text-sm font-semibold tracking-tight text-foreground",
          labelClassName
        )}
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        )}
      </label>

      {children}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const controlClasses = [
  "w-full min-h-12 rounded-xl border border-border bg-surface px-4 py-3",
  "text-sm text-foreground shadow-sm",
  "placeholder:text-muted/70",
  "transition-all duration-200",
  "hover:border-primary/30",
  "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/10",
  "disabled:cursor-not-allowed disabled:opacity-60",
].join(" ");

const controlErrorClasses =
  "border-danger focus-visible:border-danger focus-visible:ring-danger/10";

export interface TextFieldProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export function TextField({
  label,
  hint,
  error,
  containerClassName,
  className,
  required = false,
  ...props
}: TextFieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={containerClassName}
    >
      <input
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(controlClasses, error && controlErrorClasses, className)}
        {...props}
      />
    </FormField>
  );
}

export interface TextAreaProps
  extends Omit<ComponentProps<"textarea">, "id"> {
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
  compact?: boolean;
  visuallyHiddenLabel?: boolean;
}

export function TextArea({
  label,
  hint,
  error,
  containerClassName,
  className,
  required = false,
  rows = 4,
  compact = false,
  visuallyHiddenLabel = false,
  ...props
}: TextAreaProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={cn(
        compact && "gap-0",
        containerClassName
      )}
      labelClassName={visuallyHiddenLabel ? "sr-only" : undefined}
    >
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          controlClasses,
          compact
            ? "min-h-12 max-h-36 resize-none overflow-y-auto border-0 bg-transparent px-2 py-3 leading-6 shadow-none hover:border-transparent focus-visible:border-transparent focus-visible:ring-0"
            : "min-h-28 resize-y leading-relaxed",
          error && controlErrorClasses,
          className
        )}
        {...props}
      />
    </FormField>
  );
}

export interface SelectFieldProps extends Omit<ComponentProps<"select">, "id"> {
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export function SelectField({
  label,
  hint,
  error,
  containerClassName,
  className,
  required = false,
  children,
  ...props
}: SelectFieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={containerClassName}
    >
      <select
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          controlClasses,
          "cursor-pointer appearance-none",
          error && controlErrorClasses,
          className
        )}
        {...props}
      >
        {children}
      </select>
    </FormField>
  );
}
