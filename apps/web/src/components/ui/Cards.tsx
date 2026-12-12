"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "./Primitives";

export function PropertyCard({
  id,
  slug,
  title,
  locationLabel,
  imageUrl,
  pricePerNightPaise,
  rating,
  reviews,
  trustBadge,
  onWishlistToggle,
  isWishlisted = false,
}: {
  id: string;
  slug: string;
  title: string;
  locationLabel: string;
  imageUrl?: string;
  pricePerNightPaise: number;
  rating: number;
  reviews?: number;
  trustBadge?: string;
  onWishlistToggle?: (id: string) => void;
  isWishlisted?: boolean;
}) {
  const [hoveredImage, setHoveredImage] = useState(false);

  const formattedPrice = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
  }).format(pricePerNightPaise / 100);

  return (
    <Link href={`/stays/${slug}`}>
      <article className="group flex flex-col rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm transition-all duration-state-change hover:shadow-md hover:-translate-y-0.5">
        {/* Image Container */}
        <div
          className="relative aspect-[4/3] w-full overflow-hidden rounded-t-lg bg-light-surface-container"
          onMouseEnter={() => setHoveredImage(true)}
          onMouseLeave={() => setHoveredImage(false)}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-gradient-to-br from-light-surface-container-low to-light-surface-container">
              <span
                className="material-symbols-outlined text-5xl text-light-on-surface-variant"
                aria-hidden="true"
              >
                image_not_supported
              </span>
            </div>
          )}

          {/* Badge overlay */}
          {trustBadge && (
            <div className="absolute top-3 left-3">
              <Badge tone="secondary">{trustBadge}</Badge>
            </div>
          )}

          {/* Wishlist button */}
          {onWishlistToggle && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onWishlistToggle(id);
              }}
              className="absolute top-3 right-3 inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest shadow-sm transition-colors duration-state-change hover:bg-light-surface"
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  isWishlisted
                    ? "text-light-primary fill-1"
                    : "text-light-on-surface-variant"
                }`}
                aria-hidden="true"
              >
                favorite
              </span>
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 p-4">
          {/* Title & Rating */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-headline text-headline-sm text-light-on-surface line-clamp-2">
              {title}
            </h3>
            {rating > 0 && (
              <div className="flex items-center gap-1 shrink-0">
                <span className="material-symbols-outlined text-[16px] text-light-primary fill-1">
                  star
                </span>
                <span className="font-label text-label-md text-light-on-surface">
                  {rating.toFixed(1)}
                </span>
              </div>
            )}
          </div>

          {/* Location */}
          <p className="text-body-sm text-light-on-surface-variant mb-3 line-clamp-1">
            {locationLabel}
          </p>

          {/* Price */}
          <div className="mt-auto pt-3 border-t border-light-outline-variant">
            <div className="font-mono text-mono-md text-light-on-surface">
              <span className="font-mono font-semibold">{formattedPrice}</span>
              <span className="font-label text-label-sm text-light-on-surface-variant ml-1">
                / night
              </span>
            </div>
            {reviews && (
              <p className="text-label-sm text-light-on-surface-variant mt-1">
                {reviews} reviews
              </p>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}

export function DestinationCard({
  slug,
  name,
  tagline,
  startingPricePaise,
  season,
  imageUrl,
}: {
  slug: string;
  name: string;
  tagline: string;
  startingPricePaise: number;
  season: string;
  imageUrl?: string;
}) {
  const formattedPrice = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
  }).format(startingPricePaise / 100);

  return (
    <Link href={`/destinations/${slug}`}>
      <article className="group flex flex-col rounded-lg border border-light-outline-variant bg-light-inverse-surface text-light-inverse-on-surface shadow-sm transition-all duration-state-change hover:shadow-md hover:-translate-y-0.5 overflow-hidden">
        {/* Image Container */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-light-surface-container">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-gradient-to-br from-light-primary to-light-secondary">
              <span
                className="material-symbols-outlined text-5xl text-light-on-primary"
                aria-hidden="true"
              >
                landscape
              </span>
            </div>
          )}

          {/* Season badge */}
          <div className="absolute top-3 left-3">
            <Badge tone="tertiary">{season}</Badge>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 p-4">
          <h3 className="font-headline text-headline-sm mb-2 line-clamp-1">
            {name}
          </h3>
          <p className="text-body-sm text-light-inverse-on-surface/80 mb-4 line-clamp-2 flex-1">
            {tagline}
          </p>

          {/* Price */}
          <div className="font-mono text-mono-md">
            <span className="text-light-inverse-on-surface font-semibold">
              From {formattedPrice}
            </span>
            <span className="text-light-inverse-on-surface/70 ml-1">/ night</span>
          </div>
        </div>
      </article>
    </Link>
  );
}

export function AttractionCard({
  name,
  description,
  category,
  imageUrl,
}: {
  name: string;
  description: string;
  category: string;
  imageUrl?: string;
}) {
  return (
    <article className="flex flex-col rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm transition-all duration-state-change hover:shadow-md overflow-hidden">
      {/* Image */}
      <div className="relative aspect-video w-full overflow-hidden bg-light-surface-container">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            className="object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-light-secondary">
            <span
              className="material-symbols-outlined text-4xl text-light-on-secondary"
              aria-hidden="true"
            >
              attraction
            </span>
          </div>
        )}
        {category && (
          <div className="absolute top-2 left-2">
            <Badge tone="secondary">{category}</Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <h3 className="font-headline text-title-md text-light-on-surface line-clamp-1 mb-1">
          {name}
        </h3>
        <p className="text-body-sm text-light-on-surface-variant line-clamp-2">
          {description}
        </p>
      </div>
    </article>
  );
}

export function ReviewCard({
  authorName,
  rating,
  date,
  content,
  avatarUrl,
}: {
  authorName: string;
  rating: number;
  date: string;
  content: string;
  avatarUrl?: string;
}) {
  return (
    <article className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="shrink-0">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={authorName}
              width={40}
              height={40}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-light-primary flex items-center justify-center text-light-on-primary text-label-lg font-label">
              {authorName.charAt(0)}
            </div>
          )}
        </div>
        <div className="flex-1">
          <h4 className="font-label text-label-lg text-light-on-surface">
            {authorName}
          </h4>
          <p className="text-body-sm text-light-on-surface-variant">{date}</p>
        </div>
      </div>

      {/* Rating */}
      <div className="flex items-center gap-1 mb-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            className={`material-symbols-outlined text-[16px] ${
              i < Math.round(rating)
                ? "text-light-secondary fill-1"
                : "text-light-outline"
            }`}
            aria-hidden="true"
          >
            star
          </span>
        ))}
        <span className="text-label-sm text-light-on-surface-variant ml-1">
          {rating.toFixed(1)}
        </span>
      </div>

      {/* Content */}
      <p className="text-body-md text-light-on-surface">{content}</p>
    </article>
  );
}
