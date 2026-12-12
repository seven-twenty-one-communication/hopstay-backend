"use client";

import React from "react";

type EmptyStateVariant = "generic" | "search" | "wishlist" | "trips" | "results";

export function EmptyState({
  variant = "generic",
  title,
  description,
  cta,
  onCtaClick,
}: {
  variant?: EmptyStateVariant;
  title?: string;
  description?: string;
  cta?: string;
  onCtaClick?: () => void;
}) {
  const defaults: Record<
    EmptyStateVariant,
    { icon: string; title: string; description: string; cta: string }
  > = {
    generic: {
      icon: "inbox",
      title: "Nothing here yet",
      description: "Check back soon for updates and new content.",
      cta: "Go back",
    },
    search: {
      icon: "search_off",
      title: "No stays found",
      description:
        "Try adjusting your search criteria, dates, or guest count to find available properties.",
      cta: "Modify search",
    },
    wishlist: {
      icon: "favorite_border",
      title: "Your wishlist is empty",
      description: "Start adding your favourite stays and experiences to your wishlist.",
      cta: "Explore stays",
    },
    trips: {
      icon: "calendar_month",
      title: "No upcoming trips",
      description:
        "Book your next adventure with Hopstay and start collecting memories.",
      cta: "Search stays",
    },
    results: {
      icon: "travel_explore",
      title: "No results match your filters",
      description:
        "Try adjusting your filters or search terms to find what you're looking for.",
      cta: "Clear filters",
    },
  };

  const { icon, title: defaultTitle, description: defaultDescription, cta: defaultCta } =
    defaults[variant];

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-light-surface-container">
        <span
          className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>

      <div className="max-w-sm">
        <h2 className="font-headline text-headline-sm text-light-on-surface mb-2">
          {title ?? defaultTitle}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {description ?? defaultDescription}
        </p>
      </div>

      {onCtaClick && (
        <button
          onClick={onCtaClick}
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-5 py-2.5 font-label text-label-lg text-light-on-primary transition-all duration-state-change hover:bg-light-primary-container"
        >
          {cta ?? defaultCta}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "We encountered an error while loading this content. Please try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-light-error-container">
        <span
          className="material-symbols-outlined text-[32px] text-light-error"
          aria-hidden="true"
        >
          error_outline
        </span>
      </div>

      <div className="max-w-sm">
        <h2 className="font-headline text-headline-sm text-light-on-surface mb-2">
          {title}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {description}
        </p>
      </div>

      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-light-error px-5 py-2.5 font-label text-label-lg text-light-on-error transition-all duration-state-change hover:bg-light-error-container hover:text-light-error"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            refresh
          </span>
          Retry
        </button>
      )}
    </div>
  );
}

export function ErrorBoundary({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <ErrorState
        title="Unexpected error"
        description={process.env.NODE_ENV === "development" ? error.message : undefined}
        onRetry={reset}
      />
    </div>
  );
}

export function AccessibilityMessage({
  message,
  type = "info",
  id,
}: {
  message: string;
  type?: "info" | "success" | "error" | "warning";
  id?: string;
}) {
  return (
    <div
      id={id}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {message}
    </div>
  );
}
