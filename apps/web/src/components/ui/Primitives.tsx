"use client";

import React, { useRef } from "react";

type ButtonVariant = "primary" | "secondary" | "tertiary" | "ink" | "outline" | "ghost";

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 font-label text-label-lg transition-all duration-state-change disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-light-primary text-light-on-primary hover:bg-light-primary-container shadow-sm",
    secondary: "bg-light-secondary text-light-on-secondary hover:bg-light-secondary-container shadow-sm",
    tertiary: "bg-light-tertiary text-light-on-tertiary hover:bg-light-tertiary-container shadow-sm",
    ink: "bg-light-on-background text-light-background hover:bg-light-on-surface shadow-sm",
    outline:
      "border border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low",
    ghost: "text-light-on-surface-variant hover:bg-light-surface-container/70",
  };

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({
  dark = false,
  className = "",
  children,
}: {
  dark?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-lg border transition-shadow ${
        dark
          ? "border-light-surface-variant/40 bg-light-inverse-surface text-light-inverse-on-surface"
          : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shadow-sm"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "tertiary" | "warning" | "error" | "secondary" | "terracotta";
  children: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-light-surface-container text-light-on-surface-variant",
    success: "bg-light-secondary-container/40 text-light-secondary",
    tertiary: "bg-light-tertiary-container/40 text-light-tertiary",
    warning: "bg-yellow-100 text-yellow-700",
    error: "bg-light-error-container text-light-error",
    secondary: "bg-light-secondary-container text-light-on-secondary-container",
    terracotta: "bg-light-surface-variant text-light-on-surface-variant",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-label-sm font-label ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function PhoneInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  const digits = value.replace(/\D/g, "").slice(0, 10);
  return (
    <div className="flex items-center rounded-md border border-light-outline bg-light-surface-container-lowest focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
      <span className="border-r border-light-outline px-3.5 py-3 text-label-md font-label text-light-on-surface select-none">
        🇮🇳 +91
      </span>
      <input
        type="tel"
        inputMode="numeric"
        maxLength={10}
        disabled={disabled}
        value={digits}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
        placeholder="98765 43210"
        className="w-full bg-transparent px-3.5 py-3 text-body-md font-body text-light-on-surface outline-none placeholder:text-light-on-surface-variant/60"
      />
    </div>
  );
}

export function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const chars = value.padEnd(6, " ").slice(0, 6).split("");

  const handleChange = (index: number, nextChar: string) => {
    const clean = nextChar.replace(/\D/g, "");
    if (!clean) {
      const next = chars.map((c, i) => (i === index ? "" : c.trim())).join("");
      onChange(next);
      return;
    }
    if (clean.length > 1) {
      onChange(clean.slice(0, 6));
      inputsRef.current[Math.min(5, clean.length - 1)]?.focus();
      return;
    }
    const nextArr = chars.map((c) => c.trim());
    nextArr[index] = clean;
    onChange(nextArr.join(""));
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !chars[index]?.trim() && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-2.5">
      {Array.from({ length: 6 }).map((_, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={6}
          disabled={disabled}
          value={chars[idx]?.trim() ?? ""}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          aria-label={`OTP digit ${idx + 1}`}
          className="h-12 w-full rounded-md border border-light-outline bg-light-surface-container-lowest text-center text-mono-md font-mono text-light-on-surface outline-none transition duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
        />
      ))}
    </div>
  );
}
