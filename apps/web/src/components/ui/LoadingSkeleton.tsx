"use client";

import React from "react";

export function LoadingSkeleton({
  variant = "text",
  className = "",
}: {
  variant?: "text" | "image" | "card" | "line";
  className?: string;
}) {
  const baseClasses = "animate-pulse bg-light-surface-container";

  const variants = {
    text: `${baseClasses} h-4 rounded-sm w-3/4`,
    image: `${baseClasses} aspect-[4/3] rounded-lg w-full`,
    card: `${baseClasses} rounded-lg h-64 w-full`,
    line: `${baseClasses} h-3 rounded-sm w-full`,
  };

  return <div className={`${variants[variant]} ${className}`} aria-hidden="true" />;
}

export function LoadingCardGrid({
  count = 4,
  variant = "card",
}: {
  count?: number;
  variant?: "card" | "image";
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden ${
            variant === "card" ? "p-4" : ""
          }`}
        >
          <LoadingSkeleton
            variant="image"
            className={variant === "card" ? "mb-4" : ""}
          />
          {variant === "card" && (
            <div className="space-y-3">
              <LoadingSkeleton variant="text" className="w-4/5" />
              <LoadingSkeleton variant="line" className="h-2 w-3/4" />
              <LoadingSkeleton variant="text" className="w-1/2" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function LoadingSearchForm() {
  return (
    <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 space-y-4">
      <LoadingSkeleton variant="text" className="h-6 w-1/2" />
      <LoadingSkeleton variant="line" className="h-10 w-full" />
      <div className="flex gap-2">
        {[1, 2, 3].map((i) => (
          <LoadingSkeleton
            key={i}
            variant="line"
            className="h-9 flex-1 rounded-full"
          />
        ))}
      </div>
    </div>
  );
}

export function LoadingPropertyDetail() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <LoadingSkeleton variant="image" className="rounded-lg h-96" />

      <div className="space-y-4">
        <LoadingSkeleton variant="text" className="h-8 w-2/3" />
        <LoadingSkeleton variant="line" className="h-4 w-1/2" />
        <div className="grid grid-cols-2 gap-4">
          <LoadingSkeleton variant="line" className="h-4" />
          <LoadingSkeleton variant="line" className="h-4" />
        </div>
      </div>

      <div className="border-t border-light-outline-variant pt-6">
        <LoadingSkeleton variant="text" className="h-6 w-1/4 mb-4" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <LoadingSkeleton key={i} variant="line" className="h-10" />
          ))}
        </div>
      </div>
    </main>
  );
}
