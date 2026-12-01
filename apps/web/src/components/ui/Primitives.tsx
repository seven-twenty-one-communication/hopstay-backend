"use client";

import React, { useRef } from "react";

type ButtonVariant = "primary" | "ink" | "outline" | "ghost";

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-[#BC654A] text-white hover:bg-[#a6553c] shadow-sm",
    ink: "bg-[#19382F] text-white hover:bg-[#234d41] shadow-sm",
    outline:
      "border border-[#DDDCD3] bg-white text-[#19382F] hover:bg-[#F7F5F0]",
    ghost: "text-[#40574F] hover:bg-[#EBE8DF]/70",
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
      className={`rounded-[20px] border transition-shadow ${
        dark
          ? "border-[#2a4f44] bg-[#19382F] text-[#F7F5F0]"
          : "border-[#DDDCD3] bg-white text-[#19382F] shadow-[0_2px_12px_rgba(25,56,47,0.06)]"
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
  tone?: "neutral" | "success" | "terracotta" | "warning";
  children: React.ReactNode;
}) {
  const tones = {
    neutral: "bg-[#EBE8DF] text-[#40574F]",
    success: "bg-[#52765B]/15 text-[#52765B]",
    terracotta: "bg-[#F1DED5] text-[#BC654A]",
    warning: "bg-[#C78A28]/15 text-[#9a6714]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}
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
    <div className="flex items-center rounded-[12px] border border-[#DDDCD3] bg-white focus-within:border-[#19382F] focus-within:ring-1 focus-within:ring-[#19382F]">
      <span className="border-r border-[#DDDCD3] px-3.5 py-3 text-sm font-semibold text-[#19382F] select-none">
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
        className="w-full bg-transparent px-3.5 py-3 text-sm font-medium text-[#19382F] outline-none placeholder:text-[#68746E]/60"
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
          className="h-12 w-full rounded-[12px] border border-[#DDDCD3] bg-white text-center text-lg font-bold text-[#19382F] outline-none transition focus:border-[#BC654A] focus:ring-2 focus:ring-[#BC654A]/20"
        />
      ))}
    </div>
  );
}
