"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";

export function AttractionCard({
  title,
  description,
  imageUrl,
  tags,
  mapsUrl = "https://maps.google.com",
}: {
  title: string;
  description: string;
  imageUrl: string;
  tags: string[];
  mapsUrl?: string;
}) {
  return (
    <article className="h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
      <div className="relative aspect-[4/3] w-full bg-light-surface-container">
        <Image
          src={imageUrl}
          alt={title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <div className="absolute top-3 left-3 rounded-full bg-light-surface-container-lowest/95 backdrop-blur-sm px-3 py-1 font-label text-label-md text-light-on-surface border border-light-outline-variant">
          <span className="text-xs">{tags.join(" · ")}</span>
        </div>
      </div>
      <div className="p-4 flex flex-col justify-between flex-1 gap-3">
        <div>
          <h3 className="font-headline text-title-md text-light-on-surface">
            {title}
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
            {description}
          </p>
        </div>
        <Link
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline"
        >
          Open directions
          <span className="material-symbols-outlined text-[15px]">
            open_in_new
          </span>
        </Link>
      </div>
    </article>
  );
}

export function DiningCard({
  title,
  description,
  tags,
  imageUrl,
  location,
  verifiedHours,
  priceForTwo,
  mapsUrl = "https://maps.google.com",
  reviewsUrl = "https://maps.google.com",
}: {
  title: string;
  description: string;
  tags: string[];
  imageUrl: string;
  location: string;
  verifiedHours?: string;
  priceForTwo?: string;
  mapsUrl?: string;
  reviewsUrl?: string;
}) {
  return (
    <article className="h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
      <div className="relative aspect-[4/3] w-full bg-light-surface-container">
        <Image
          src={imageUrl}
          alt={title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 50vw"
        />
        <div className="absolute bottom-3 left-3 rounded-full bg-light-surface-container-lowest/95 backdrop-blur-sm px-3 py-1 font-label text-label-md text-light-on-surface border border-light-outline-variant">
          <span className="text-xs">{tags.join(" · ")}</span>
        </div>
      </div>
      <div className="p-5 flex flex-col justify-between flex-1 gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-headline text-headline-sm text-light-on-surface">
              {title}
            </h3>
            {priceForTwo && (
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums text-xs whitespace-nowrap">
                {priceForTwo}
              </span>
            )}
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            <span className="font-semibold text-light-on-surface">
              Hopstay Editorial:
            </span>{" "}
            {description}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {location}
            {verifiedHours && ` · Verified hours: ${verifiedHours}`}
          </span>
          <div className="flex items-center gap-4">
            <Link
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Directions
            </Link>
            <Link
              href={reviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              External reviews
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ItineraryCard({
  title,
  description,
  note,
}: {
  title: string;
  description: string;
  note: string;
}) {
  return (
    <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="font-headline text-headline-sm text-light-on-surface">
          {title}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {description}
        </p>
      </div>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        {note}
      </p>
    </div>
  );
}

export function StayRidePromoCard({
  title,
  description,
  stayButtonText = "Explore stays",
  rideButtonText = "Rent scooty or car",
  onStayClick: stayHref = "/search",
  onRideClick: rideHref = "/rides",
}: {
  title: string;
  description: string;
  stayButtonText?: string;
  rideButtonText?: string;
  onStayClick?: string;
  onRideClick?: string;
}) {
  return (
    <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="font-headline text-headline-sm text-light-on-surface">
          {title}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {description}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          href={stayHref}
          className="inline-flex items-center justify-center rounded-full bg-light-primary px-5 py-2.5 text-light-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container"
        >
          {stayButtonText}
        </Link>
        <Link
          href={rideHref}
          className="inline-flex items-center justify-center rounded-full bg-light-secondary px-5 py-2.5 text-light-on-secondary font-label text-label-lg transition-colors duration-state-change hover:opacity-90"
        >
          {rideButtonText}
        </Link>
      </div>
    </div>
  );
}
