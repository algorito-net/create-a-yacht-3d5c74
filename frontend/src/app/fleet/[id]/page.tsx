"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Plus_Jakarta_Sans } from "next/font/google";
import { cn } from "@/lib/utils";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

// ─── Types ────────────────────────────────────────────────────────────────────

interface YachtSpec {
  label: string;
  value: string;
  icon: string;
}

interface Amenity {
  icon: string;
  label: string;
}

interface CrewMember {
  name: string;
  role: string;
  experience: string;
  imageSeed: string;
  bio: string;
  certifications: string[];
}

interface YachtDetail {
  id: number;
  name: string;
  type: string;
  location: string;
  description: string;
  length_ft: number;
  capacity: number;
  cabins: number;
  speed_knots: number;
  year_built: number;
  price_per_day: number;
  rating: number;
  reviews_count: number;
  image_seed: string;
  amenities: string[];
  is_available: boolean;
}

// ─── Static Demo Data ─────────────────────────────────────────────────────────

const GALLERY_SEEDS = [
  "yacht-hero",
  "yacht-deck",
  "yacht-interior",
  "yacht-cabin",
  "yacht-dining",
  "yacht-sunset",
];

const AMENITIES: Amenity[] = [
  { icon: "🛜", label: "High-Speed Wi-Fi" },
  { icon: "🍾", label: "Premium Bar" },
  { icon: "🎵", label: "Surround Sound" },
  { icon: "❄️", label: "Air Conditioning" },
  { icon: "🏊", label: "Swim Platform" },
  { icon: "🤿", label: "Snorkeling Gear" },
  { icon: "🛶", label: "Tender & Dinghy" },
  { icon: "🎣", label: "Fishing Equipment" },
  { icon: "🍳", label: "Gourmet Kitchen" },
  { icon: "📺", label: "Satellite TV" },
  { icon: "🛁", label: "Jacuzzi On Deck" },
  { icon: "🚴", label: "Water Sports Toys" },
  { icon: "☀️", label: "Sun Deck Loungers" },
  { icon: "🔭", label: "Stargazing Setup" },
  { icon: "🎮", label: "Entertainment Suite" },
  { icon: "💆", label: "Onboard Spa" },
];

const CREW: CrewMember[] = [
  {
    name: "Captain Marco Delacroix",
    role: "Captain",
    experience: "18 years",
    imageSeed: "captain-marco",
    bio: "A seasoned mariner with deep expertise in Mediterranean and Caribbean waters, Captain Marco has logged over 90,000 nautical miles. His calm demeanor and encyclopedic knowledge of hidden coves make every voyage unforgettable.",
    certifications: ["MCA Master 3000GT", "STCW", "RYA Yachtmaster Ocean"],
  },
  {
    name: "Sofia Andreou",
    role: "First Mate & Dive Instructor",
    experience: "11 years",
    imageSeed: "crew-sofia",
    bio: "Sofia combines exceptional seamanship with PADI Master Scuba Diver Trainer credentials. She expertly manages all water sports activities and ensures guest safety both above and below the surface.",
    certifications: ["PADI MSDT", "RYA Yachtmaster Offshore", "First Aid"],
  },
  {
    name: "Chef Laurent Moreau",
    role: "Executive Chef",
    experience: "14 years",
    imageSeed: "chef-laurent",
    bio: "Laurent trained at Le Cordon Bleu Paris before bringing his culinary artistry to the high seas. Specializing in Mediterranean cuisine with global influences, he crafts bespoke menus tailored to each guest's tastes.",
    certifications: ["Le Cordon Bleu Diploma", "WSET Level 3", "HACCP"],
  },
];

const MOCK_YACHT: YachtDetail = {
  id: 1,
  name: "Azure Horizon",
  type: "Superyacht",
  location: "Dubrovnik, Croatia",
  description:
    "Azure Horizon is the pinnacle of luxury maritime engineering — a 165-foot superyacht that redefines what it means to sail in style. Her sweeping lines and expansive glass surfaces invite the sea inside, while her deep-blue hull commands attention in any port. Aboard Azure Horizon, every detail has been meticulously curated: from the hand-stitched Italian leather interiors to the custom-commissioned artwork that adorns the main salon. Her stabilization system ensures a smooth passage even in choppy conditions, while her whisper-quiet engines allow you to drop anchor in secluded bays without disturbing the tranquility of nature. Whether you're island-hopping the Dalmatian Coast, exploring the Greek archipelago, or cruising the French Riviera, Azure Horizon transforms every passage into a destination in its own right.",
  length_ft: 165,
  capacity: 12,
  cabins: 6,
  speed_knots: 18,
  year_built: 2021,
  price_per_day: 18500,
  rating: 4.97,
  reviews_count: 143,
  image_seed: "azure-horizon-yacht",
  amenities: AMENITIES.map((a) => a.label),
  is_available: true,
};

// ─── Calendar Helper ──────────────────────────────────────────────────────────

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Simulate booked date ranges
const BOOKED_RANGES: Array<[Date, Date]> = [
  [new Date(2026, 2, 5), new Date(2026, 2, 12)],
  [new Date(2026, 2, 20), new Date(2026, 2, 25)],
  [new Date(2026, 3, 8), new Date(2026, 3, 16)],
];

function isDateBooked(date: Date): boolean {
  return BOOKED_RANGES.some(
    ([start, end]) => date >= start && date <= end
  );
}

function isDatePast(date: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const stars = Array.from({ length: 5 }, (_, i) => {
    const filled = i < Math.floor(rating);
    const partial = !filled && i < rating;
    return { filled, partial };
  });

  const iconSize = size === "lg" ? "text-xl" : "text-sm";

  return (
    <div className="flex items-center gap-0.5">
      {stars.map((star, i) => (
        <span key={i} className={cn(iconSize, "leading-none")}>
          {star.filled ? "★" : star.partial ? "✩" : "☆"}
        </span>
      ))}
    </div>
  );
}

function SpecBadge({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-5 text-center shadow-sm hover:shadow-md transition-all hover:scale-[1.02] duration-200">
      <span className="text-3xl">{icon}</span>
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-widest">{label}</span>
      <span className="text-lg font-700 text-foreground font-bold">{value}</span>
    </div>
  );
}

// ─── Availability Calendar ────────────────────────────────────────────────────

function AvailabilityCalendar({
  onRangeSelect,
}: {
  onRangeSelect: (start: Date | null, end: Date | null) => void;
}) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const [rangeStart, setRangeStart] = useState<Date | null>(null);
  const [rangeEnd, setRangeEnd] = useState<Date | null>(null);
  const [selecting, setSelecting] = useState(false);

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  function handleDayClick(day: number) {
    const clicked = new Date(viewYear, viewMonth, day);
    if (isDateBooked(clicked) || isDatePast(clicked)) return;

    if (!selecting || rangeEnd) {
      setRangeStart(clicked);
      setRangeEnd(null);
      setSelecting(true);
      onRangeSelect(clicked, null);
    } else {
      if (clicked < rangeStart!) {
        setRangeStart(clicked);
        setRangeEnd(rangeStart);
        onRangeSelect(clicked, rangeStart);
      } else {
        setRangeEnd(clicked);
        onRangeSelect(rangeStart, clicked);
      }
      setSelecting(false);
    }
  }

  function isDayInRange(day: number): boolean {
    const d = new Date(viewYear, viewMonth, day);
    const end = selecting ? hoverDate : rangeEnd;
    if (!rangeStart || !end) return false;
    const [lo, hi] = rangeStart <= end ? [rangeStart, end] : [end, rangeStart];
    return d > lo && d < hi;
  }

  function isDayRangeStart(day: number): boolean {
    if (!rangeStart) return false;
    const d = new Date(viewYear, viewMonth, day);
    return d.toDateString() === rangeStart.toDateString();
  }

  function isDayRangeEnd(day: number): boolean {
    const end = selecting ? hoverDate : rangeEnd;
    if (!end) return false;
    const d = new Date(viewYear, viewMonth, day);
    return d.toDateString() === end.toDateString();
  }

  function prevMonth() {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  }

  function nextMonth() {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  }

  const canGoPrev = viewYear > today.getFullYear() || viewMonth > today.getMonth();

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={prevMonth}
          disabled={!canGoPrev}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          ‹
        </button>
        <span className="font-semibold text-foreground">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <button
          onClick={nextMonth}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          ›
        </button>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 mb-2">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: firstDay }, (_, i) => (
          <div key={`empty-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const date = new Date(viewYear, viewMonth, day);
          const booked = isDateBooked(date);
          const past = isDatePast(date);
          const isStart = isDayRangeStart(day);
          const isEnd = isDayRangeEnd(day);
          const inRange = isDayInRange(day);
          const isToday = date.toDateString() === today.toDateString();
          const unavailable = booked || past;

          return (
            <button
              key={day}
              onClick={() => handleDayClick(day)}
              onMouseEnter={() => selecting && setHoverDate(date)}
              onMouseLeave={() => selecting && setHoverDate(null)}
              disabled={unavailable}
              className={cn(
                "relative h-9 w-full flex items-center justify-center text-sm rounded-lg transition-all duration-150 font-medium",
                unavailable && "opacity-30 cursor-not-allowed line-through",
                !unavailable && "cursor-pointer",
                booked && "bg-muted",
                isStart && "bg-primary text-primary-foreground rounded-lg",
                isEnd && "bg-primary text-primary-foreground rounded-lg",
                inRange && !isStart && !isEnd && "bg-primary/20 text-primary rounded-none",
                !isStart && !isEnd && !inRange && !unavailable && "hover:bg-muted hover:text-foreground",
                isToday && !isStart && !isEnd && "ring-1 ring-primary",
              )}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-primary/20 inline-block" />
          Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-muted inline-block opacity-40" />
          Unavailable
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm ring-1 ring-primary inline-block" />
          Today
        </span>
      </div>
    </div>
  );
}

// ─── Pricing Calculator ───────────────────────────────────────────────────────

function PricingCalculator({
  pricePerDay,
  yachtName,
  yachtId,
}: {
  pricePerDay: number;
  yachtName: string;
  yachtId: string;
}) {
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [guests, setGuests] = useState(2);

  const handleRangeSelect = useCallback((start: Date | null, end: Date | null) => {
    setStartDate(start);
    setEndDate(end);
  }, []);

  const nights = startDate && endDate
    ? Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  const baseTotal = nights * pricePerDay;
  const captainFee = nights > 0 ? nights * 450 : 0;
  const provisioningFee = nights > 0 ? guests * nights * 85 : 0;
  const serviceFee = baseTotal * 0.08;
  const grandTotal = baseTotal + captainFee + provisioningFee + serviceFee;

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  const bookingUrl = `https://booking.azuresail.com/checkout?yacht=${yachtId}&start=${startDate?.toISOString().split("T")[0] ?? ""}&end=${endDate?.toISOString().split("T")[0] ?? ""}&guests=${guests}`;

  return (
    <div className="space-y-5">
      {/* Guest selector */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Number of Guests</label>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setGuests(g => Math.max(1, g - 1))}
            className="w-9 h-9 rounded-lg border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted transition-colors active:scale-95"
          >
            −
          </button>
          <span className="flex-1 text-center text-lg font-semibold text-foreground">{guests}</span>
          <button
            onClick={() => setGuests(g => Math.min(12, g + 1))}
            className="w-9 h-9 rounded-lg border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted transition-colors active:scale-95"
          >
            +
          </button>
        </div>
      </div>

      {/* Calendar */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Select Dates <span className="text-muted-foreground font-normal">(click start then end)</span>
        </label>
        <AvailabilityCalendar onRangeSelect={handleRangeSelect} />
      </div>

      {/* Selected range display */}
      {startDate && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-muted p-3">
            <p className="text-xs text-muted-foreground mb-0.5">Check-in</p>
            <p className="font-semibold text-sm text-foreground">
              {startDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted p-3">
            <p className="text-xs text-muted-foreground mb-0.5">Check-out</p>
            <p className="font-semibold text-sm text-foreground">
              {endDate
                ? endDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                : "—"}
            </p>
          </div>
        </div>
      )}

      {/* Cost breakdown */}
      {nights > 0 && endDate && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {formatCurrency(pricePerDay)} × {nights} night{nights > 1 ? "s" : ""}
            </span>
            <span className="text-foreground font-medium">{formatCurrency(baseTotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Captain & crew fee</span>
            <span className="text-foreground font-medium">{formatCurrency(captainFee)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Provisioning ({guests} guests)</span>
            <span className="text-foreground font-medium">{formatCurrency(provisioningFee)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Service fee (8%)</span>
            <span className="text-foreground font-medium">{formatCurrency(serviceFee)}</span>
          </div>
          <div className="border-t border-border pt-2.5 flex justify-between">
            <span className="font-semibold text-foreground">Total</span>
            <span className="font-bold text-primary text-lg">{formatCurrency(grandTotal)}</span>
          </div>
        </div>
      )}

      {/* CTA */}
      <a
        href={bookingUrl}
        className={cn(
          "block w-full text-center rounded-xl px-6 py-4 font-bold text-base transition-all duration-200 active:scale-95",
          "bg-primary text-primary-foreground hover:opacity-90 shadow-lg hover:shadow-xl",
          !endDate && "opacity-70 pointer-events-none"
        )}
      >
        {endDate ? `Book Now — ${nights} Night${nights > 1 ? "s" : ""}` : "Select Dates to Book"}
      </a>

      {startDate && !endDate && (
        <p className="text-center text-xs text-muted-foreground">
          Now click a checkout date on the calendar above
        </p>
      )}

      <p className="text-center text-xs text-muted-foreground">
        No charge until confirmed · Free cancellation up to 30 days before charter
      </p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function YachtDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [yacht] = useState<YachtDetail>(MOCK_YACHT);
  const [activeImage, setActiveImage] = useState(0);
  const [activeTab, setActiveTab] = useState<"overview" | "specs" | "crew" | "reviews">("overview");

  const gallerySeeds = GALLERY_SEEDS.map((s) => `${s}-${id ?? "1"}`);

  const specs: YachtSpec[] = [
    { icon: "📏", label: "Length", value: `${yacht.length_ft} ft` },
    { icon: "👥", label: "Capacity", value: `${yacht.capacity} guests` },
    { icon: "🛏️", label: "Cabins", value: `${yacht.cabins} cabins` },
    { icon: "⚡", label: "Top Speed", value: `${yacht.speed_knots} knots` },
    { icon: "🏗️", label: "Year Built", value: `${yacht.year_built}` },
    { icon: "📍", label: "Home Port", value: yacht.location },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveImage((i) => (i + 1) % gallerySeeds.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [gallerySeeds.length]);

  const bookingUrl = `https://booking.azuresail.com/checkout?yacht=${id}&guests=2`;

  return (
    <div className={cn(plusJakartaSans.variable, "font-[var(--font-plus-jakarta-sans)]")}>
      <main className="min-h-screen bg-background animate-in fade-in slide-in-from-bottom-4 duration-500">

        {/* ── Hero Gallery ─────────────────────────────────────────────── */}
        <section className="relative">
          {/* Main image */}
          <div className="relative h-[60vh] min-h-[420px] overflow-hidden">
            <img
              src={`https://picsum.photos/seed/${gallerySeeds[activeImage]}/1400/700`}
              alt={`${yacht.name} — view ${activeImage + 1}`}
              className="w-full h-full object-cover transition-opacity duration-700"
            />
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

            {/* Badge */}
            <div className="absolute top-5 left-5">
              <span className="rounded-full px-3 py-1 text-xs font-semibold bg-primary text-primary-foreground uppercase tracking-widest shadow-md">
                {yacht.type}
              </span>
            </div>

            {/* Gallery nav dots */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
              {gallerySeeds.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "rounded-full transition-all duration-300",
                    i === activeImage
                      ? "w-6 h-2 bg-primary"
                      : "w-2 h-2 bg-primary/40 hover:bg-primary/70"
                  )}
                  aria-label={`View image ${i + 1}`}
                />
              ))}
            </div>

            {/* Arrow controls */}
            <button
              onClick={() => setActiveImage((i) => (i - 1 + gallerySeeds.length) % gallerySeeds.length)}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/60 border border-border flex items-center justify-center text-foreground hover:bg-background/80 transition-colors backdrop-blur-sm"
              aria-label="Previous image"
            >
              ‹
            </button>
            <button
              onClick={() => setActiveImage((i) => (i + 1) % gallerySeeds.length)}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/60 border border-border flex items-center justify-center text-foreground hover:bg-background/80 transition-colors backdrop-blur-sm"
              aria-label="Next image"
            >
              ›
            </button>
          </div>

          {/* Thumbnail strip */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex gap-3 -mt-14 relative z-10 pb-4 overflow-x-auto scrollbar-hide">
              {gallerySeeds.map((seed, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "flex-shrink-0 w-24 h-16 rounded-xl overflow-hidden border-2 transition-all duration-200 hover:scale-[1.05]",
                    i === activeImage ? "border-primary shadow-lg" : "border-transparent opacity-70 hover:opacity-100"
                  )}
                  aria-label={`Thumbnail ${i + 1}`}
                >
                  <img
                    src={`https://picsum.photos/seed/${seed}/200/150`}
                    alt={`${yacht.name} thumbnail ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── Main Content ─────────────────────────────────────────────── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

            {/* Left column: Details */}
            <div className="lg:col-span-2 space-y-10">

              {/* Title & meta */}
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div>
                    <h1 className="text-4xl font-extrabold text-foreground leading-tight mb-1">
                      {yacht.name}
                    </h1>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <span>📍</span>
                      <span>{yacht.location}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-2">
                      <StarRating rating={yacht.rating} size="lg" />
                      <span className="font-bold text-foreground text-lg">{yacht.rating}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {yacht.reviews_count} verified reviews
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        yacht.is_available
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {yacht.is_available ? "✓ Available" : "Fully Booked"}
                    </span>
                  </div>
                </div>

                {/* Price highlight */}
                <div className="inline-flex items-baseline gap-1.5 mt-2">
                  <span className="text-3xl font-extrabold text-primary">
                    ${yacht.price_per_day.toLocaleString()}
                  </span>
                  <span className="text-muted-foreground text-sm font-medium">/ day</span>
                </div>
              </div>

              {/* Tab navigation */}
              <div className="border-b border-border">
                <nav className="flex gap-1 -mb-px overflow-x-auto">
                  {(["overview", "specs", "crew", "reviews"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={cn(
                        "px-4 py-3 text-sm font-semibold capitalize whitespace-nowrap border-b-2 transition-all duration-200",
                        activeTab === tab
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                      )}
                    >
                      {tab}
                    </button>
                  ))}
                </nav>
              </div>

              {/* Tab: Overview */}
              {activeTab === "overview" && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  <div>
                    <h2 className="text-xl font-bold text-foreground mb-4">About This Yacht</h2>
                    <p className="text-muted-foreground leading-relaxed text-base">
                      {yacht.description}
                    </p>
                  </div>

                  {/* Quick specs strip */}
                  <div>
                    <h2 className="text-xl font-bold text-foreground mb-4">At a Glance</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {specs.map((spec) => (
                        <SpecBadge key={spec.label} icon={spec.icon} label={spec.label} value={spec.value} />
                      ))}
                    </div>
                  </div>

                  {/* Amenities */}
                  <div>
                    <h2 className="text-xl font-bold text-foreground mb-4">Amenities & Features</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {AMENITIES.map((amenity) => (
                        <div
                          key={amenity.label}
                          className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 hover:bg-muted transition-colors hover:scale-[1.02] duration-200"
                        >
                          <span className="text-xl flex-shrink-0">{amenity.icon}</span>
                          <span className="text-xs font-medium text-foreground leading-snug">{amenity.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Book Now */}
                  <div className="lg:hidden">
                    <a
                      href={bookingUrl}
                      className="block w-full text-center rounded-xl px-6 py-4 font-bold text-base bg-primary text-primary-foreground hover:opacity-90 shadow-lg hover:shadow-xl transition-all duration-200 active:scale-95"
                    >
                      Book Now — ${yacht.price_per_day.toLocaleString()}/day
                    </a>
                  </div>
                </div>
              )}

              {/* Tab: Specs */}
              {activeTab === "specs" && (
                <div className="animate-in fade-in duration-300 space-y-6">
                  <h2 className="text-xl font-bold text-foreground">Full Specifications</h2>

                  <div className="rounded-2xl border border-border overflow-hidden shadow-sm">
                    <table className="w-full">
                      <tbody>
                        {[
                          ["Vessel Name", yacht.name],
                          ["Type / Category", yacht.type],
                          ["Overall Length", `${yacht.length_ft} ft (${(yacht.length_ft * 0.3048).toFixed(1)} m)`],
                          ["Maximum Guests", `${yacht.capacity} persons`],
                          ["Sleeping Cabins", `${yacht.cabins} cabins`],
                          ["Maximum Speed", `${yacht.speed_knots} knots`],
                          ["Cruising Speed", `${(yacht.speed_knots * 0.75).toFixed(0)} knots`],
                          ["Year Built", yacht.year_built.toString()],
                          ["Home Port", yacht.location],
                          ["Hull Material", "Fiberglass reinforced polymer"],
                          ["Engines", "Twin MTU 16V 2000 M96"],
                          ["Fuel Capacity", "12,500 L"],
                          ["Water Capacity", "4,200 L"],
                          ["Range", "1,800 nautical miles"],
                          ["Flag", "Cayman Islands"],
                          ["Classification", "Lloyd's Register +100A1"],
                          ["Charter Price", `$${yacht.price_per_day.toLocaleString()} / day`],
                        ].map(([label, value], i) => (
                          <tr
                            key={label}
                            className={cn(
                              "border-b border-border last:border-none transition-colors",
                              i % 2 === 0 ? "bg-card" : "bg-muted/30"
                            )}
                          >
                            <td className="px-5 py-3.5 text-sm font-semibold text-muted-foreground w-2/5">{label}</td>
                            <td className="px-5 py-3.5 text-sm text-foreground font-medium">{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Interior layout image */}
                  <div className="rounded-2xl overflow-hidden border border-border shadow-sm">
                    <img
                      src={`https://picsum.photos/seed/yacht-floorplan-${id}/800/400`}
                      alt={`${yacht.name} interior layout`}
                      className="w-full h-56 object-cover"
                    />
                    <div className="px-5 py-3 bg-card">
                      <p className="text-xs text-muted-foreground">Deck layout and cabin arrangement — {yacht.name}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Crew */}
              {activeTab === "crew" && (
                <div className="animate-in fade-in duration-300 space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-foreground mb-1">Your Expert Crew</h2>
                    <p className="text-muted-foreground text-sm">
                      Every AzureSail charter comes with a dedicated professional crew hand-selected for their expertise and passion for exceptional hospitality.
                    </p>
                  </div>

                  <div className="space-y-5">
                    {CREW.map((member) => (
                      <div
                        key={member.name}
                        className="rounded-2xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-all hover:scale-[1.01] duration-200"
                      >
                        <div className="flex flex-col sm:flex-row gap-5">
                          <img
                            src={`https://picsum.photos/seed/${member.imageSeed}/120/120`}
                            alt={`${member.name} portrait`}
                            className="w-20 h-20 rounded-full object-cover border-2 border-border flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                              <div>
                                <h3 className="font-bold text-foreground text-lg leading-tight">{member.name}</h3>
                                <p className="text-primary text-sm font-medium">{member.role}</p>
                              </div>
                              <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground">
                                {member.experience} exp.
                              </span>
                            </div>
                            <p className="text-muted-foreground text-sm leading-relaxed mb-3">{member.bio}</p>
                            <div className="flex flex-wrap gap-2">
                              {member.certifications.map((cert) => (
                                <span
                                  key={cert}
                                  className="rounded-full px-2.5 py-0.5 text-xs font-medium border border-border text-muted-foreground"
                                >
                                  ✓ {cert}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-border bg-muted/30 p-5 flex gap-4 items-start">
                    <span className="text-2xl flex-shrink-0">💡</span>
                    <div>
                      <p className="font-semibold text-foreground text-sm mb-0.5">Custom Crew Requests</p>
                      <p className="text-muted-foreground text-sm">
                        Need a specific chef speciality, a multilingual crew, or additional staff? Contact our concierge team to tailor your crew manifest to perfection.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Reviews */}
              {activeTab === "reviews" && (
                <div className="animate-in fade-in duration-300 space-y-6">
                  {/* Rating summary */}
                  <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      <div className="text-center">
                        <div className="text-6xl font-extrabold text-primary">{yacht.rating}</div>
                        <StarRating rating={yacht.rating} size="lg" />
                        <p className="text-sm text-muted-foreground mt-1">{yacht.reviews_count} reviews</p>
                      </div>
                      <div className="flex-1 space-y-2.5 w-full">
                        {[
                          { label: "Crew & Service", score: 4.98 },
                          { label: "Comfort", score: 4.96 },
                          { label: "Cleanliness", score: 4.95 },
                          { label: "Value", score: 4.92 },
                          { label: "Location", score: 4.99 },
                        ].map(({ label, score }) => (
                          <div key={label} className="flex items-center gap-3">
                            <span className="text-xs text-muted-foreground w-28 flex-shrink-0">{label}</span>
                            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-all duration-1000"
                                style={{ width: `${(score / 5) * 100}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-foreground w-8 text-right">{score}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Review cards */}
                  <div className="space-y-4">
                    {[
                      {
                        name: "Alexandra M.",
                        date: "January 2026",
                        rating: 5,
                        text: "An absolutely transcendent experience. Azure Horizon exceeded every expectation — the crew was impeccable, the food extraordinary, and the vessel itself is a work of art. We explored hidden Adriatic coves that we never would have discovered on our own.",
                        imageSeed: "reviewer-alex",
                        nights: 10,
                        guests: 8,
                      },
                      {
                        name: "James & Fiona T.",
                        date: "December 2025",
                        rating: 5,
                        text: "Our honeymoon charter was nothing short of magical. Captain Marco found us the most spectacular anchorages, and Chef Laurent's cooking had us wondering how we'd ever eat at restaurants again. Worth every penny.",
                        imageSeed: "reviewer-james",
                        nights: 7,
                        guests: 2,
                      },
                      {
                        name: "The Harrington Family",
                        date: "October 2025",
                        rating: 5,
                        text: "We charter yachts every year and Azure Horizon is genuinely in a class of its own. Our children (ages 8 and 12) had the time of their lives with the water toys and snorkeling. Sofia is a wonderful dive instructor — patient and encouraging.",
                        imageSeed: "reviewer-family",
                        nights: 14,
                        guests: 6,
                      },
                    ].map((review) => (
                      <div
                        key={review.name}
                        className="rounded-2xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-all hover:scale-[1.01] duration-200"
                      >
                        <div className="flex items-start gap-4 mb-3">
                          <img
                            src={`https://picsum.photos/seed/${review.imageSeed}/100/100`}
                            alt={`${review.name} avatar`}
                            className="w-11 h-11 rounded-full object-cover flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-foreground">{review.name}</p>
                              <span className="text-xs text-muted-foreground">{review.date}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <StarRating rating={review.rating} />
                              <span className="text-xs text-muted-foreground">
                                {review.nights} nights · {review.guests} guests
                              </span>
                            </div>
                          </div>
                        </div>
                        <p className="text-muted-foreground text-sm leading-relaxed">"{review.text}"</p>
                      </div>
                    ))}
                  </div>

                  <button className="w-full rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                    Load more reviews ({yacht.reviews_count - 3} remaining)
                  </button>
                </div>
              )}

            </div>

            {/* Right column: Sticky booking card */}
            <div className="lg:col-span-1">
              <div className="sticky top-6 space-y-5">
                <div className="rounded-2xl border border-border bg-card shadow-md p-6">
                  {/* Card header */}
                  <div className="flex items-baseline justify-between mb-5">
                    <div>
                      <span className="text-2xl font-extrabold text-primary">
                        ${yacht.price_per_day.toLocaleString()}
                      </span>
                      <span className="text-muted-foreground text-sm ml-1">/ night</span>
                    </div>
                    <div className="flex items-center gap-1 text-sm">
                      <span className="text-foreground">★ {yacht.rating}</span>
                      <span className="text-muted-foreground">({yacht.reviews_count})</span>
                    </div>
                  </div>

                  <PricingCalculator
                    pricePerDay={yacht.price_per_day}
                    yachtName={yacht.name}
                    yachtId={id ?? "1"}
                  />
                </div>

                {/* Trust signals */}
                <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Why book with AzureSail?</h3>
                  {[
                    { icon: "🔒", text: "Secure encrypted payments" },
                    { icon: "✅", text: "Vetted & certified crew" },
                    { icon: "💬", text: "24/7 concierge support" },
                    { icon: "🔄", text: "Free cancellation (30 days)" },
                    { icon: "🏆", text: "Guaranteed best rate" },
                  ].map(({ icon, text }) => (
                    <div key={text} className="flex items-center gap-2.5 text-sm">
                      <span>{icon}</span>
                      <span className="text-muted-foreground">{text}</span>
                    </div>
                  ))}
                </div>

                {/* Direct inquiry */}
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-sm text-muted-foreground mb-3">
                    Have a bespoke request or want to speak with our charter specialists?
                  </p>
                  <a
                    href={`https://booking.azuresail.com/enquire?yacht=${id}`}
                    className="block w-full text-center rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors active:scale-95"
                  >
                    Send an Enquiry
                  </a>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* ── Similar Yachts ───────────────────────────────────────────── */}
        <section className="border-t border-border mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-extrabold text-foreground">You Might Also Like</h2>
              <Link
                href="/fleet"
                className="text-sm font-medium text-primary hover:opacity-80 transition-opacity"
              >
                View All →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { seed: "similar-yacht-a", name: "Sapphire Dreams", type: "Motor Yacht", price: 12800, rating: 4.94, location: "Mykonos, Greece" },
                { seed: "similar-yacht-b", name: "Côte d'Azur", type: "Sailing Yacht", price: 9500, rating: 4.91, location: "Cannes, France" },
                { seed: "similar-yacht-c", name: "Poseidon's Pride", type: "Catamaran", price: 8200, rating: 4.88, location: "Ibiza, Spain" },
              ].map((y) => (
                <Link
                  key={y.seed}
                  href={`/fleet/${y.seed}`}
                  className="rounded-2xl border border-border bg-card shadow-sm hover:shadow-md transition-all hover:scale-[1.02] duration-200 overflow-hidden group"
                >
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={`https://picsum.photos/seed/${y.seed}/600/350`}
                      alt={`${y.name} yacht`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/70 to-transparent" />
                    <span className="absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-xs font-medium bg-primary/90 text-primary-foreground">
                      {y.type}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-foreground mb-0.5">{y.name}</h3>
                    <p className="text-xs text-muted-foreground mb-2">📍 {y.location}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs">
                        <span className="text-foreground">★ {y.rating}</span>
                      </div>
                      <span className="text-sm font-bold text-primary">
                        ${y.price.toLocaleString()}<span className="text-xs font-normal text-muted-foreground">/day</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Full-width Book Now Banner ───────────────────────────────── */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={`https://picsum.photos/seed/cta-banner-yacht/1400/500`}
              alt="Luxury yacht at sunset"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
          </div>
          <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground mb-4">
              Ready to Set Sail on <span className="text-primary">{yacht.name}</span>?
            </h2>
            <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
              Join the world's most discerning travelers aboard AzureSail's flagship vessel.
              Limited availability — secure your charter today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href={bookingUrl}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-8 py-4 font-bold text-base bg-primary text-primary-foreground hover:opacity-90 shadow-xl hover:shadow-2xl transition-all duration-200 active:scale-95"
              >
                ⚓ Book Now — From ${yacht.price_per_day.toLocaleString()}/day
              </a>
              <a
                href={`https://booking.azuresail.com/enquire?yacht=${id}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-8 py-4 font-bold text-base border border-border text-foreground hover:bg-card/80 transition-colors active:scale-95 backdrop-blur-sm"
              >
                💬 Speak to an Expert
              </a>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}