"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  SlidersHorizontal,
  X,
  Star,
  Users,
  Anchor,
  MapPin,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  ArrowUpDown,
  Ship,
  Sailboat,
  Waves,
  Crown,
  Zap,
  Filter,
  Heart,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type YachtType = "motor" | "sailing" | "catamaran" | "superyacht" | "gulet" | "sport";

interface Yacht {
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

interface Filters {
  types: YachtType[];
  capacityMin: number;
  capacityMax: number;
  priceMin: number;
  priceMax: number;
  locations: string[];
  availableOnly: boolean;
}

type SortField = "price_asc" | "price_desc" | "rating" | "size" | "newest";
type ViewMode = "grid" | "list";

// ─── Constants ────────────────────────────────────────────────────────────────

const YACHT_TYPES: { value: YachtType; label: string; icon: React.ReactNode }[] = [
  { value: "motor", label: "Motor Yacht", icon: <Ship className="w-4 h-4" /> },
  { value: "sailing", label: "Sailing Yacht", icon: <Sailboat className="w-4 h-4" /> },
  { value: "catamaran", label: "Catamaran", icon: <Waves className="w-4 h-4" /> },
  { value: "superyacht", label: "Superyacht", icon: <Crown className="w-4 h-4" /> },
  { value: "gulet", label: "Gulet", icon: <Anchor className="w-4 h-4" /> },
  { value: "sport", label: "Sport", icon: <Zap className="w-4 h-4" /> },
];

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: "rating", label: "Top Rated" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "size", label: "Largest First" },
  { value: "newest", label: "Newest First" },
];

const LOCATIONS = [
  "Mediterranean",
  "Caribbean",
  "Adriatic Sea",
  "Aegean Sea",
  "French Riviera",
  "Amalfi Coast",
  "Dubrovnik, Croatia",
  "Santorini, Greece",
  "Ibiza, Spain",
  "Miami, Florida",
  "Bahamas",
  "British Virgin Islands",
];

const PAGE_SIZE = 9;

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_YACHTS: Yacht[] = [
  { id: 1, name: "Azure Horizon", type: "superyacht", description: "A magnificent superyacht offering unparalleled luxury across open seas.", length_ft: 180, capacity: 12, cabins: 6, speed_knots: 18, year_built: 2021, price_per_day: 12500, rating: 4.9, location: "Mediterranean", image_seed: "azure-horizon", amenities: ["Jacuzzi", "Gym", "Cinema", "Chef"], is_available: true },
  { id: 2, name: "Celestial Wind", type: "sailing", description: "A classic sailing yacht built for performance and elegance.", length_ft: 75, capacity: 8, cabins: 4, speed_knots: 12, year_built: 2019, price_per_day: 3800, rating: 4.7, location: "Aegean Sea", image_seed: "celestial-wind", amenities: ["BBQ", "Snorkeling Gear", "Paddleboards"], is_available: true },
  { id: 3, name: "Sapphire Dreams", type: "catamaran", description: "Spacious and stable, perfect for family adventures.", length_ft: 65, capacity: 10, cabins: 5, speed_knots: 10, year_built: 2020, price_per_day: 4200, rating: 4.8, location: "Caribbean", image_seed: "sapphire-dreams", amenities: ["Trampoline", "Water Toys", "Kayaks"], is_available: true },
  { id: 4, name: "Neptune's Fury", type: "motor", description: "Power and precision — built for those who demand the best.", length_ft: 95, capacity: 10, cabins: 4, speed_knots: 32, year_built: 2022, price_per_day: 7800, rating: 4.6, location: "French Riviera", image_seed: "neptunes-fury", amenities: ["Jet Ski", "Gym", "Sun Deck"], is_available: true },
  { id: 5, name: "Ivory Pearl", type: "gulet", description: "A traditional Turkish gulet reimagined with modern luxury.", length_ft: 85, capacity: 16, cabins: 8, speed_knots: 9, year_built: 2018, price_per_day: 5500, rating: 4.5, location: "Adriatic Sea", image_seed: "ivory-pearl", amenities: ["Hammam", "Dining Deck", "Wi-Fi"], is_available: true },
  { id: 6, name: "Thunderstrike", type: "sport", description: "Experience raw speed on the water like never before.", length_ft: 42, capacity: 6, cabins: 2, speed_knots: 55, year_built: 2023, price_per_day: 2100, rating: 4.4, location: "Ibiza, Spain", image_seed: "thunderstrike", amenities: ["GPS", "Sound System"], is_available: true },
  { id: 7, name: "Golden Seraph", type: "superyacht", description: "The pinnacle of maritime luxury — five-star service at sea.", length_ft: 220, capacity: 14, cabins: 8, speed_knots: 22, year_built: 2023, price_per_day: 25000, rating: 5.0, location: "Amalfi Coast", image_seed: "golden-seraph", amenities: ["Helipad", "Spa", "Cinema", "Chef", "Gym"], is_available: true },
  { id: 8, name: "Coral Breeze", type: "catamaran", description: "A relaxed catamaran designed for island hopping.", length_ft: 55, capacity: 8, cabins: 4, speed_knots: 9, year_built: 2020, price_per_day: 3100, rating: 4.6, location: "Bahamas", image_seed: "coral-breeze", amenities: ["Snorkeling", "Kayaks", "BBQ"], is_available: true },
  { id: 9, name: "Poseidon's Grace", type: "sailing", description: "Racing performance meets refined comfort on this ocean cruiser.", length_ft: 90, capacity: 10, cabins: 5, speed_knots: 15, year_built: 2017, price_per_day: 5200, rating: 4.7, location: "Dubrovnik, Croatia", image_seed: "poseidons-grace", amenities: ["Carbon Rig", "Gennaker", "Sat TV"], is_available: true },
  { id: 10, name: "Crimson Tide", type: "motor", description: "Sleek and sophisticated, engineered for coastal cruising.", length_ft: 72, capacity: 8, cabins: 4, speed_knots: 28, year_built: 2021, price_per_day: 6200, rating: 4.5, location: "Santorini, Greece", image_seed: "crimson-tide", amenities: ["Tender", "Paddleboard", "Wi-Fi"], is_available: true },
  { id: 11, name: "Mirage Voyager", type: "gulet", description: "Explore hidden coves and ancient harbors aboard this elegant gulet.", length_ft: 78, capacity: 14, cabins: 7, speed_knots: 10, year_built: 2019, price_per_day: 4800, rating: 4.3, location: "Aegean Sea", image_seed: "mirage-voyager", amenities: ["Dining Deck", "Snorkeling", "Water Toys"], is_available: false },
  { id: 12, name: "Eclipse Racer", type: "sport", description: "Precision-engineered for the thrill-seeker on the water.", length_ft: 38, capacity: 4, cabins: 2, speed_knots: 60, year_built: 2022, price_per_day: 1800, rating: 4.8, location: "Miami, Florida", image_seed: "eclipse-racer", amenities: ["Radar", "GPS", "Sound System"], is_available: true },
  { id: 13, name: "Blue Odyssey", type: "sailing", description: "Circumnavigate the Mediterranean on this ocean-ready sloop.", length_ft: 60, capacity: 6, cabins: 3, speed_knots: 11, year_built: 2016, price_per_day: 2800, rating: 4.4, location: "French Riviera", image_seed: "blue-odyssey", amenities: ["Autopilot", "Chart Plotter", "Spinnaker"], is_available: true },
  { id: 14, name: "Crystal Empress", type: "superyacht", description: "Timeless elegance meets cutting-edge technology.", length_ft: 195, capacity: 12, cabins: 7, speed_knots: 20, year_built: 2020, price_per_day: 18500, rating: 4.9, location: "Caribbean", image_seed: "crystal-empress", amenities: ["Pool", "Helipad", "Spa", "Cinema"], is_available: true },
  { id: 15, name: "Island Wanderer", type: "catamaran", description: "Your home away from home across the islands.", length_ft: 70, capacity: 12, cabins: 6, speed_knots: 11, year_built: 2021, price_per_day: 4500, rating: 4.6, location: "British Virgin Islands", image_seed: "island-wanderer", amenities: ["Water Toys", "Kayaks", "Paddleboards", "BBQ"], is_available: true },
  { id: 16, name: "Stormbreaker", type: "motor", description: "Raw power and Italian craftsmanship in one breathtaking package.", length_ft: 110, capacity: 12, cabins: 5, speed_knots: 38, year_built: 2022, price_per_day: 9800, rating: 4.7, location: "Amalfi Coast", image_seed: "stormbreaker", amenities: ["Jacuzzi", "Tender", "Gym", "Wi-Fi"], is_available: true },
  { id: 17, name: "Saffron Sunset", type: "gulet", description: "Drift through turquoise waters as the sun paints the sky.", length_ft: 92, capacity: 18, cabins: 9, speed_knots: 10, year_built: 2017, price_per_day: 6100, rating: 4.5, location: "Adriatic Sea", image_seed: "saffron-sunset", amenities: ["Hammam", "BBQ", "Wi-Fi", "Dining Deck"], is_available: true },
  { id: 18, name: "Velocity X", type: "sport", description: "Zero to adrenaline in seconds — this yacht means business.", length_ft: 45, capacity: 6, cabins: 2, speed_knots: 65, year_built: 2023, price_per_day: 2400, rating: 4.9, location: "Miami, Florida", image_seed: "velocity-x", amenities: ["GPS", "Night Vision", "Sound System"], is_available: true },
];

// ─── Helper functions ─────────────────────────────────────────────────────────

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

function getTypeColor(type: YachtType): string {
  const map: Record<YachtType, string> = {
    motor: "bg-primary/10 text-primary border-primary/20",
    sailing: "bg-primary/10 text-primary border-primary/20",
    catamaran: "bg-primary/10 text-primary border-primary/20",
    superyacht: "bg-primary/10 text-primary border-primary/20",
    gulet: "bg-primary/10 text-primary border-primary/20",
    sport: "bg-primary/10 text-primary border-primary/20",
  };
  return map[type] ?? "bg-muted text-muted-foreground border-border";
}

function getTypeIcon(type: YachtType) {
  const icons: Record<YachtType, React.ReactNode> = {
    motor: <Ship className="w-3 h-3" />,
    sailing: <Sailboat className="w-3 h-3" />,
    catamaran: <Waves className="w-3 h-3" />,
    superyacht: <Crown className="w-3 h-3" />,
    gulet: <Anchor className="w-3 h-3" />,
    sport: <Zap className="w-3 h-3" />,
  };
  return icons[type];
}

// ─── YachtCard Component ──────────────────────────────────────────────────────

function YachtCard({ yacht, viewMode }: { yacht: Yacht; viewMode: ViewMode }) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  if (viewMode === "list") {
    return (
      <div className="group rounded-2xl border border-border bg-card shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
        <div className="flex flex-col sm:flex-row">
          {/* Image */}
          <div className="relative sm:w-72 h-52 sm:h-auto flex-shrink-0 overflow-hidden">
            <div
              className={cn(
                "absolute inset-0 bg-muted animate-pulse transition-opacity duration-500",
                imageLoaded ? "opacity-0" : "opacity-100"
              )}
            />
            <img
              src={`https://picsum.photos/seed/${yacht.image_seed}/600/400`}
              alt={`${yacht.name} — ${yacht.type} yacht available in ${yacht.location}`}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              onLoad={() => setImageLoaded(true)}
            />
            {!yacht.is_available && (
              <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center">
                <span className="text-muted-foreground font-semibold text-sm border border-border rounded-full px-4 py-1.5">
                  Unavailable
                </span>
              </div>
            )}
            <button
              onClick={() => setIsWishlisted(!isWishlisted)}
              className="absolute top-3 right-3 p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border hover:bg-card transition-colors active:scale-95"
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Heart
                className={cn("w-4 h-4 transition-colors", isWishlisted ? "fill-primary text-primary" : "text-muted-foreground")}
              />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", getTypeColor(yacht.type))}>
                      {getTypeIcon(yacht.type)}
                      {yacht.type.charAt(0).toUpperCase() + yacht.type.slice(1)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Star className="w-3 h-3 fill-primary text-primary" />
                      {yacht.rating.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                    {yacht.name}
                  </h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" />
                    {yacht.location}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-2xl font-bold text-primary">{formatPrice(yacht.price_per_day)}</p>
                  <p className="text-xs text-muted-foreground">per day</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{yacht.description}</p>
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-lg px-2.5 py-1.5">
                  <Users className="w-3.5 h-3.5" /> {yacht.capacity} guests
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-lg px-2.5 py-1.5">
                  <Anchor className="w-3.5 h-3.5" /> {yacht.cabins} cabins
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-lg px-2.5 py-1.5">
                  <Waves className="w-3.5 h-3.5" /> {yacht.length_ft} ft
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-lg px-2.5 py-1.5">
                  <Zap className="w-3.5 h-3.5" /> {yacht.speed_knots} kts
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 mt-5 pt-4 border-t border-border">
              <Link
                href={`/fleet/${yacht.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all"
              >
                <Eye className="w-4 h-4" />
                View Details
              </Link>
              <Link
                href={`/book/${yacht.id}`}
                className="flex-1 inline-flex items-center justify-center rounded-lg border border-border bg-muted px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-card active:scale-95 transition-all"
              >
                Book Now
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group rounded-2xl border border-border bg-card shadow-sm hover:shadow-xl hover:scale-[1.02] transition-all duration-300 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
      {/* Image */}
      <div className="relative h-56 overflow-hidden">
        <div
          className={cn(
            "absolute inset-0 bg-muted animate-pulse transition-opacity duration-500",
            imageLoaded ? "opacity-0" : "opacity-100"
          )}
        />
        <img
          src={`https://picsum.photos/seed/${yacht.image_seed}/600/400`}
          alt={`${yacht.name} — ${yacht.type} yacht in ${yacht.location}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          onLoad={() => setImageLoaded(true)}
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
          <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm", getTypeColor(yacht.type))}>
            {getTypeIcon(yacht.type)}
            {yacht.type.charAt(0).toUpperCase() + yacht.type.slice(1)}
          </span>
          <button
            onClick={() => setIsWishlisted(!isWishlisted)}
            className="p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border hover:bg-card transition-colors active:scale-95"
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              className={cn("w-4 h-4 transition-colors", isWishlisted ? "fill-primary text-primary" : "text-muted-foreground")}
            />
          </button>
        </div>

        {/* Unavailable overlay */}
        {!yacht.is_available && (
          <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center">
            <span className="text-muted-foreground font-semibold text-sm border border-border rounded-full px-4 py-1.5 bg-card/80">
              Currently Unavailable
            </span>
          </div>
        )}

        {/* Bottom info */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium text-foreground/90">
          <MapPin className="w-3 h-3" />
          {yacht.location}
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
            {yacht.name}
          </h3>
          <div className="flex items-center gap-1 text-sm ml-2 flex-shrink-0">
            <Star className="w-3.5 h-3.5 fill-primary text-primary" />
            <span className="font-semibold text-foreground">{yacht.rating.toFixed(1)}</span>
          </div>
        </div>

        <p className="text-xs text-muted-foreground line-clamp-2 mb-4">{yacht.description}</p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="flex flex-col items-center bg-muted rounded-xl py-2.5 px-1">
            <Users className="w-3.5 h-3.5 text-primary mb-1" />
            <span className="text-xs font-semibold text-foreground">{yacht.capacity}</span>
            <span className="text-[10px] text-muted-foreground">Guests</span>
          </div>
          <div className="flex flex-col items-center bg-muted rounded-xl py-2.5 px-1">
            <Anchor className="w-3.5 h-3.5 text-primary mb-1" />
            <span className="text-xs font-semibold text-foreground">{yacht.cabins}</span>
            <span className="text-[10px] text-muted-foreground">Cabins</span>
          </div>
          <div className="flex flex-col items-center bg-muted rounded-xl py-2.5 px-1">
            <Waves className="w-3.5 h-3.5 text-primary mb-1" />
            <span className="text-xs font-semibold text-foreground">{yacht.length_ft}ft</span>
            <span className="text-[10px] text-muted-foreground">Length</span>
          </div>
        </div>

        {/* Price + CTA */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div>
            <p className="text-xl font-bold text-primary">{formatPrice(yacht.price_per_day)}</p>
            <p className="text-[10px] text-muted-foreground">per day</p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/fleet/${yacht.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-2 text-xs font-medium text-foreground hover:bg-card active:scale-95 transition-all"
            >
              <Eye className="w-3.5 h-3.5" />
              Details
            </Link>
            <Link
              href={`/book/${yacht.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all"
            >
              Book Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Filter Sidebar ───────────────────────────────────────────────────────────

function FilterSidebar({
  filters,
  onFiltersChange,
  onReset,
  isOpen,
  onClose,
}: {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  onReset: () => void;
  isOpen: boolean;
  onClose: () => void;
}) {
  const toggleType = (type: YachtType) => {
    const updated = filters.types.includes(type)
      ? filters.types.filter((t) => t !== type)
      : [...filters.types, type];
    onFiltersChange({ ...filters, types: updated });
  };

  const toggleLocation = (loc: string) => {
    const updated = filters.locations.includes(loc)
      ? filters.locations.filter((l) => l !== loc)
      : [...filters.locations, loc];
    onFiltersChange({ ...filters, locations: updated });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-border">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-primary" />
          <h2 className="font-bold text-foreground">Filters</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            className="text-xs text-muted-foreground hover:text-primary transition-colors font-medium"
          >
            Reset all
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors lg:hidden"
            aria-label="Close filters"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8">

        {/* Yacht Type */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Yacht Type</h3>
          <div className="space-y-2">
            {YACHT_TYPES.map(({ value, label, icon }) => (
              <label
                key={value}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <div
                  onClick={() => toggleType(value)}
                  className={cn(
                    "w-4 h-4 rounded flex-shrink-0 border-2 flex items-center justify-center transition-all cursor-pointer",
                    filters.types.includes(value)
                      ? "bg-primary border-primary"
                      : "border-border group-hover:border-primary/50"
                  )}
                >
                  {filters.types.includes(value) && (
                    <svg className="w-2.5 h-2.5 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <div
                  onClick={() => toggleType(value)}
                  className="flex items-center gap-2 text-sm text-muted-foreground group-hover:text-foreground transition-colors"
                >
                  <span className="text-primary/70">{icon}</span>
                  {label}
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Capacity */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Guest Capacity</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Min Guests</label>
              <input
                type="range"
                min={1}
                max={20}
                value={filters.capacityMin}
                onChange={(e) =>
                  onFiltersChange({ ...filters, capacityMin: Number(e.target.value) })
                }
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1</span>
                <span className="font-semibold text-primary">{filters.capacityMin}</span>
                <span>20+</span>
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Max Guests</label>
              <input
                type="range"
                min={1}
                max={20}
                value={filters.capacityMax}
                onChange={(e) =>
                  onFiltersChange({ ...filters, capacityMax: Number(e.target.value) })
                }
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1</span>
                <span className="font-semibold text-primary">{filters.capacityMax}</span>
                <span>20+</span>
              </div>
            </div>
          </div>
        </div>

        {/* Price Range */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Price per Day</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Min Price</label>
              <input
                type="range"
                min={0}
                max={30000}
                step={500}
                value={filters.priceMin}
                onChange={(e) =>
                  onFiltersChange({ ...filters, priceMin: Number(e.target.value) })
                }
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>$0</span>
                <span className="font-semibold text-primary">{formatPrice(filters.priceMin)}</span>
                <span>$30k</span>
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Max Price</label>
              <input
                type="range"
                min={0}
                max={30000}
                step={500}
                value={filters.priceMax}
                onChange={(e) =>
                  onFiltersChange({ ...filters, priceMax: Number(e.target.value) })
                }
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>$0</span>
                <span className="font-semibold text-primary">{formatPrice(filters.priceMax)}</span>
                <span>$30k</span>
              </div>
            </div>
          </div>
        </div>

        {/* Location */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Location</h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {LOCATIONS.map((loc) => (
              <label key={loc} className="flex items-center gap-3 cursor-pointer group">
                <div
                  onClick={() => toggleLocation(loc)}
                  className={cn(
                    "w-4 h-4 rounded flex-shrink-0 border-2 flex items-center justify-center transition-all cursor-pointer",
                    filters.locations.includes(loc)
                      ? "bg-primary border-primary"
                      : "border-border group-hover:border-primary/50"
                  )}
                >
                  {filters.locations.includes(loc) && (
                    <svg className="w-2.5 h-2.5 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span
                  onClick={() => toggleLocation(loc)}
                  className="text-sm text-muted-foreground group-hover:text-foreground transition-colors"
                >
                  {loc}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Availability */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Availability</h3>
          <label className="flex items-center gap-3 cursor-pointer group">
            <div
              onClick={() => onFiltersChange({ ...filters, availableOnly: !filters.availableOnly })}
              className={cn(
                "relative w-10 h-5 rounded-full transition-colors cursor-pointer flex-shrink-0",
                filters.availableOnly ? "bg-primary" : "bg-muted border border-border"
              )}
            >
              <div
                className={cn(
                  "absolute top-0.5 w-4 h-4 rounded-full bg-background shadow-sm transition-transform duration-200",
                  filters.availableOnly ? "translate-x-5" : "translate-x-0.5"
                )}
              />
            </div>
            <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
              Available yachts only
            </span>
          </label>
        </div>
      </div>

      {/* Apply Button (mobile) */}
      <div className="p-4 border-t border-border lg:hidden">
        <button
          onClick={onClose}
          className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all"
        >
          Apply Filters
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-72 flex-shrink-0 rounded-2xl border border-border bg-card shadow-sm h-fit sticky top-24">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="absolute inset-y-0 left-0 w-80 max-w-full bg-card border-r border-border shadow-2xl flex flex-col animate-in slide-in-from-left duration-300">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
        <Anchor className="w-10 h-10 text-muted-foreground" />
      </div>
      <h3 className="text-2xl font-bold text-foreground mb-2">No yachts found</h3>
      <p className="text-muted-foreground max-w-md mb-8">
        No yachts match your current filters. Try adjusting your criteria or resetting the filters to explore our full fleet.
      </p>
      <button
        onClick={onReset}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all"
      >
        <Filter className="w-4 h-4" />
        Reset Filters
      </button>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const pages = useMemo(() => {
    const result: (number | "...")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) result.push(i);
    } else {
      result.push(1);
      if (currentPage > 3) result.push("...");
      for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
        result.push(i);
      }
      if (currentPage < totalPages - 2) result.push("...");
      result.push(totalPages);
    }
    return result;
  }, [currentPage, totalPages]);

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 py-8">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="p-2 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
        aria-label="Previous page"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {pages.map((page, idx) =>
        page === "..." ? (
          <span key={`ellipsis-${idx}`} className="w-9 h-9 flex items-center justify-center text-muted-foreground text-sm">
            …
          </span>
        ) : (
          <button
            key={page}
            onClick={() => onPageChange(page as number)}
            className={cn(
              "w-9 h-9 rounded-lg text-sm font-medium transition-all active:scale-95",
              currentPage === page
                ? "bg-primary text-primary-foreground shadow-sm"
                : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            aria-label={`Page ${page}`}
            aria-current={currentPage === page ? "page" : undefined}
          >
            {page}
          </button>
        )
      )}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="p-2 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
        aria-label="Next page"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

// ─── Default filter state ─────────────────────────────────────────────────────

const DEFAULT_FILTERS: Filters = {
  types: [],
  capacityMin: 1,
  capacityMax: 20,
  priceMin: 0,
  priceMax: 30000,
  locations: [],
  availableOnly: false,
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function FleetPage() {
  const [yachts, setYachts] = useState<Yacht[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState<SortField>("rating");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Simulate API fetch
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setYachts(MOCK_YACHTS);
      setIsLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Reset page on filter/sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters, sortBy, searchQuery]);

  const filteredAndSorted = useMemo(() => {
    let result = [...yachts];

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (y) =>
          y.name.toLowerCase().includes(q) ||
          y.location.toLowerCase().includes(q) ||
          y.type.toLowerCase().includes(q) ||
          y.description.toLowerCase().includes(q)
      );
    }

    // Type filter
    if (filters.types.length > 0) {
      result = result.filter((y) => filters.types.includes(y.type));
    }

    // Capacity filter
    result = result.filter(
      (y) => y.capacity >= filters.capacityMin && y.capacity <= filters.capacityMax
    );

    // Price filter
    result = result.filter(
      (y) => y.price_per_day >= filters.priceMin && y.price_per_day <= filters.priceMax
    );

    // Location filter
    if (filters.locations.length > 0) {
      result = result.filter((y) => filters.locations.includes(y.location));
    }

    // Availability filter
    if (filters.availableOnly) {
      result = result.filter((y) => y.is_available);
    }

    // Sort
    switch (sortBy) {
      case "price_asc":
        result.sort((a, b) => a.price_per_day - b.price_per_day);
        break;
      case "price_desc":
        result.sort((a, b) => b.price_per_day - a.price_per_day);
        break;
      case "rating":
        result.sort((a, b) => b.rating - a.rating);
        break;
      case "size":
        result.sort((a, b) => b.length_ft - a.length_ft);
        break;
      case "newest":
        result.sort((a, b) => b.year_built - a.year_built);
        break;
    }

    return result;
  }, [yachts, filters, sortBy, searchQuery]);

  const totalPages = Math.ceil(filteredAndSorted.length / PAGE_SIZE);
  const paginatedYachts = filteredAndSorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.types.length) count++;
    if (filters.capacityMin > 1 || filters.capacityMax < 20) count++;
    if (filters.priceMin > 0 || filters.priceMax < 30000) count++;
    if (filters.locations.length) count++;
    if (filters.availableOnly) count++;
    return count;
  }, [filters]);

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setSearchQuery("");
    setSortBy("rating");
    setCurrentPage(1);
  }, []);

  // Skeleton loader
  const SkeletonCard = () => (
    <div className="rounded-2xl border border-border bg-card overflow-hidden animate-pulse">
      <div className="h-56 bg-muted" />
      <div className="p-5 space-y-3">
        <div className="h-4 bg-muted rounded-lg w-3/4" />
        <div className="h-3 bg-muted rounded-lg w-full" />
        <div className="h-3 bg-muted rounded-lg w-2/3" />
        <div className="grid grid-cols-3 gap-2 pt-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 bg-muted rounded-xl" />
          ))}
        </div>
        <div className="h-8 bg-muted rounded-lg w-full pt-2" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* ── Hero Banner ── */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0">
          <img
            src="https://picsum.photos/seed/fleet-hero/1200/600"
            alt="Stunning aerial view of our luxury yacht fleet on crystal clear waters"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/40 to-background" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 backdrop-blur-sm px-4 py-1.5 mb-6">
            <Anchor className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-semibold text-muted-foreground tracking-wider uppercase">
              {MOCK_YACHTS.length} Vessels Available
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground mb-4 tracking-tight">
            Our Premium{" "}
            <span className="text-primary">Fleet</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From intimate sailing yachts to magnificent superyachts — discover the perfect vessel for your next adventure on the water.
          </p>
        </div>
      </section>

      {/* ── Main Content ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-8">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search yachts, locations, types…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-border bg-card pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort */}
          <div className="relative">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="appearance-none rounded-lg border border-border bg-card pl-9 pr-8 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronLeft className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none -rotate-90" />
          </div>

          {/* View toggle */}
          <div className="flex items-center border border-border rounded-lg bg-card overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "p-2.5 transition-colors",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "p-2.5 transition-colors",
                viewMode === "list"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
              aria-label="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile filter button */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted active:scale-95 transition-all"
          >
            <Filter className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Results meta */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-muted-foreground">
            {isLoading ? (
              <span className="inline-block w-32 h-4 bg-muted rounded animate-pulse" />
            ) : (
              <>
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {Math.min((currentPage - 1) * PAGE_SIZE + 1, filteredAndSorted.length)}–{Math.min(currentPage * PAGE_SIZE, filteredAndSorted.length)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-foreground">{filteredAndSorted.length}</span>{" "}
                yachts
              </>
            )}
          </p>

          {/* Active filter pills */}
          {activeFilterCount > 0 && (
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {filters.types.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  {t}
                  <button
                    onClick={() =>
                      setFilters((f) => ({ ...f, types: f.types.filter((x) => x !== t) }))
                    }
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {filters.availableOnly && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                  Available only
                  <button
                    onClick={() => setFilters((f) => ({ ...f, availableOnly: false }))}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                onClick={handleReset}
                className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Layout: Sidebar + Grid */}
        <div className="flex gap-8 items-start">
          {/* Filter Sidebar */}
          <FilterSidebar
            filters={filters}
            onFiltersChange={setFilters}
            onReset={handleReset}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />

          {/* Yacht Grid */}
          <div className="flex-1 min-w-0">
            {isLoading ? (
              <div
                className={cn(
                  "grid gap-6",
                  viewMode === "grid"
                    ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                    : "grid-cols-1"
                )}
              >
                {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : filteredAndSorted.length === 0 ? (
              <EmptyState onReset={handleReset} />
            ) : (
              <>
                <div
                  className={cn(
                    "grid gap-6",
                    viewMode === "grid"
                      ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                      : "grid-cols-1"
                  )}
                >
                  {paginatedYachts.map((yacht, idx) => (
                    <div
                      key={yacht.id}
                      style={{ animationDelay: `${idx * 60}ms` }}
                    >
                      <YachtCard yacht={yacht} viewMode={viewMode} />
                    </div>
                  ))}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </>
            )}
          </div>
        </div>
      </main>

      {/* ── CTA Banner ── */}
      <section className="border-t border-border bg-card mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            Can't find the perfect yacht?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Our charter specialists are ready to curate a bespoke sailing experience tailored exclusively to your vision.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all"
            >
              <Anchor className="w-4 h-4" />
              Talk to a Specialist
            </Link>
            <Link
              href="/experiences"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-8 py-3 text-sm font-semibold text-foreground hover:bg-muted active:scale-95 transition-all"
            >
              Explore Experiences
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}