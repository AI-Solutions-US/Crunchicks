import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className = "", ...props }: InputProps) {
  return (
    <input
      className={`min-h-12 w-full rounded-lg border border-border bg-white px-4 text-base text-primary placeholder:text-secondary focus:border-brand ${className}`}
      {...props}
    />
  );
}
