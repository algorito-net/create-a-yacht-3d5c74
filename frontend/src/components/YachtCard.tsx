"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import {
  MapPin,
  Users,
  BedDouble,
  Star,
  Sailboat,
  Waves,
  Crown,
  Zap,
  Ruler,
  Ship,
  Anchor,
} from "lucide-react";
import { cn } from "@/lib/utils";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export type YachtType =
  | "motor"
  | "sailing"
  | "catamaran"
  | "superyacht"
  | "gulet"
  | "sport";

export interface Yacht {
  id: number;
  name: string;
  type: YachtType;
  description: string;
  length_ft: number;
  capacity: number;
  cabins: number;
  speed_knots: number;
  year_built: number;
  price_per_day: number;
  rating: number;
  location: string;
  image_seed: string;
  amenities: string[];
  is_available: boolean;
}

interface YachtTypeConfig {
  label: string;
  icon: React.ReactNode;
  className: string;
}

function getYachtTypeConfig(type: YachtType): YachtTypeConfig {
  const iconSize = "h-3 w-3";
  const configs: Record<YachtType, YachtTypeConfig> = {
    sailing: {
      label: "Sailing",
      icon: <Sailboat className={iconSize} />,
      className: "bg-primary/10 text-primary",
    },
    motor: {
      label: "Motor",
      icon: <Ship className={iconSize} />,
      className: "bg-muted text-muted-foreground",
    },
    catamaran: {
      label: "Catamaran",
      icon: <Waves className={iconSize} />,
      className: "bg-muted text-muted-foreground",
    },
    superyacht: {
      label: "Superyacht",
      icon: <Crown className={iconSize} />,
      className: "bg-primary/10 text-primary",
    },
    gulet: {
      label: "Gulet",
      icon: <Anchor className={iconSize} />,
      className: "bg-muted text-muted-foreground",
    },
    sport: {
      label: "Sport",
      icon: <Zap className={iconSize} />,
      className: "bg-muted text-muted-foreground",
    },
  };
  return configs[type];
}

function StarRating({ rating }: { rating: number }) {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating - fullStars >= 0.5;
  const totalStars = 5;
  const reviewCount = Math.floor(rating * 23 + 11);

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: totalStars }).map((_, i) => (
          <Star
            key={i}
            className={cn(
              "h-3.5 w-3.5",
              i < fullStars
                ? "fill-primary text-primary"
                : i === fullStars && hasHalfStar
                ? "fill-primary/40 text-primary"
                : "fill-muted text-muted-foreground/40"
            )}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-foreground">
        {rating.toFixed(1)}
      </span>
      <span className="text-xs text-muted-foreground">({reviewCount})</span>
    </div>
  );
}

export default function YachtCard({ yacht }: { yacht: Yacht }) {
  const typeConfig = getYachtTypeConfig(yacht.type);
  const imageUrl = `https://picsum.photos/seed/${yacht.image_seed}/800/500`;

  return (
    <div
      className={cn(
        plusJakartaSans.className,
        "group relative flex flex-col rounded-2xl border border-border bg-card shadow-sm",
        "hover:shadow-md hover:scale-[1.02] transition-all duration-200",
        "animate-in fade-in slide-in-from-bottom-4 duration-500",
        "overflow-hidden"
      )}
    >
      {/* Image Container */}
      <div className="relative overflow-hidden rounded-t-2xl aspect-[16/10]">
        <img
          src={imageUrl}
          alt={`${yacht.name} – ${yacht.type} yacht available in ${yacht.location}`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Gradient overlay for bottom legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/30 via-transparent to-transparent pointer-events-none" />

        {/* Availability Badge — top right */}
        <div className="absolute top-3 right-3">
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm",
              yacht.is_available
                ? "bg-primary/90 text-primary-foreground"
                : "bg-muted/90 text-muted-foreground"
            )}
          >
            {yacht.is_available ? "Available" : "Unavailable"}
          </span>
        </div>

        {/* Type Badge — top left */}
        <div className="absolute top-3 left-3">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm",
              typeConfig.className
            )}
          >
            {typeConfig.icon}
            {typeConfig.label}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        {/* Star Rating */}
        <StarRating rating={yacht.rating} />

        {/* Yacht Name */}
        <h3 className="text-lg font-bold text-foreground leading-tight tracking-tight line-clamp-1">
          {yacht.name}
        </h3>

        {/* Location */}
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="text-sm truncate">{yacht.location}</span>
        </div>

        {/* Specs Row */}
        <div className="flex items-center gap-4 py-3 border-t border-b border-border">
          {/* Capacity */}
          <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-medium whitespace-nowrap">
              <span className="text-foreground font-semibold">
                {yacht.capacity}
              </span>{" "}
              guests
            </span>
          </div>

          {/* Length */}
          <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
            <Ruler className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-medium whitespace-nowrap">
              <span className="text-foreground font-semibold">
                {yacht.length_ft}
              </span>{" "}
              ft
            </span>
          </div>

          {/* Cabins */}
          <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
            <BedDouble className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-medium whitespace-nowrap">
              <span className="text-foreground font-semibold">
                {yacht.cabins}
              </span>{" "}
              {yacht.cabins === 1 ? "cabin" : "cabins"}
            </span>
          </div>
        </div>

        {/* Price + CTA Row */}
        <div className="flex items-center justify-between mt-auto pt-1">
          {/* Pricing */}
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground font-medium">
              Starting from
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-foreground">
                ${yacht.price_per_day.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground font-medium">
                / day
              </span>
            </div>
          </div>

          {/* View Details CTA */}
          <Link
            href={`/fleet/${yacht.id}`}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium",
              "bg-primary text-primary-foreground",
              "hover:bg-primary/90 transition-colors",
              "active:scale-95 transition-transform",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            )}
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}