from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------


class YachtCategory(str, Enum):
    sailing = "sailing"
    motor = "motor"
    catamaran = "catamaran"
    superyacht = "superyacht"
    gulet = "gulet"


class BookingStatus(str, Enum):
    pending = "pending"
    confirmed = "confirmed"
    cancelled = "cancelled"
    completed = "completed"


# ---------------------------------------------------------------------------
# Yacht Schemas
# ---------------------------------------------------------------------------


class YachtBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str = Field(
        ...,
        min_length=2,
        max_length=120,
        examples=["Azure Horizon"],
        description="Display name of the yacht",
    )
    slug: str = Field(
        ...,
        min_length=2,
        max_length=120,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
        examples=["azure-horizon"],
        description="URL-safe unique identifier",
    )
    category: YachtCategory = Field(
        ...,
        description="Type / category of the yacht",
    )
    description: str | None = Field(
        default=None,
        max_length=4000,
        description="Rich text / markdown description shown on the detail page",
    )
    length_m: Decimal = Field(
        ...,
        gt=0,
        le=200,
        decimal_places=2,
        description="Overall length in metres",
    )
    capacity: int = Field(
        ...,
        ge=1,
        le=500,
        description="Maximum number of guests allowed on board",
    )
    cabins: int = Field(
        ...,
        ge=0,
        le=100,
        description="Number of sleeping cabins",
    )
    price_per_day: Decimal = Field(
        ...,
        gt=0,
        decimal_places=2,
        description="Base charter price per day in USD",
    )
    location: str = Field(
        ...,
        max_length=200,
        examples=["Dubrovnik, Croatia"],
        description="Home port / departure location",
    )
    hero_image_url: str | None = Field(
        default=None,
        max_length=2048,
        description="Primary hero image URL",
    )
    image_urls: list[str] = Field(
        default_factory=list,
        description="Additional gallery image URLs",
    )
    amenities: list[str] = Field(
        default_factory=list,
        description="List of on-board amenities (e.g. Wi-Fi, Air Conditioning)",
    )
    is_available: bool = Field(
        default=True,
        description="Whether the yacht is currently available for booking",
    )
    year_built: int | None = Field(
        default=None,
        ge=1900,
        le=2100,
        description="Year the yacht was built",
    )
    crew_included: bool = Field(
        default=False,
        description="Whether a professional crew is included in the price",
    )

    @field_validator("slug")
    @classmethod
    def slug_must_be_lowercase(cls, v: str) -> str:
        return v.lower().strip()

    @field_validator("price_per_day", "length_m", mode="before")
    @classmethod
    def coerce_to_decimal(cls, v: Any) -> Decimal:
        if isinstance(v, (int, float, str)):
            return Decimal(str(v))
        return v


class YachtCreate(YachtBase):
    """Schema used when creating a new yacht (POST /api/yachts)."""

    model_config = ConfigDict(from_attributes=True)


class YachtRead(YachtBase):
    """Schema returned to clients — includes server-generated fields."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v),
        }


class YachtListResponse(BaseModel):
    """Paginated list of yachts."""

    model_config = ConfigDict(from_attributes=True)

    items: list[YachtRead]
    total: int = Field(..., ge=0, description="Total number of matching yachts")
    page: int = Field(..., ge=1, description="Current page number (1-indexed)")
    page_size: int = Field(..., ge=1, le=100, description="Items per page")
    pages: int = Field(..., ge=0, description="Total number of pages")

    @model_validator(mode="after")
    def compute_pages(self) -> "YachtListResponse":
        if self.page_size > 0:
            import math
            object.__setattr__(self, "pages", math.ceil(self.total / self.page_size))
        return self


# ---------------------------------------------------------------------------
# Booking Schemas
# ---------------------------------------------------------------------------


class BookingBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    yacht_id: UUID = Field(..., description="FK — the yacht being booked")
    start_date: date = Field(..., description="Charter start date (inclusive)")
    end_date: date = Field(..., description="Charter end date (inclusive)")
    guests: int = Field(
        ...,
        ge=1,
        description="Number of guests (must not exceed yacht capacity)",
    )
    customer_name: str = Field(
        ...,
        min_length=2,
        max_length=200,
        description="Full name of the primary guest / charterer",
    )
    customer_email: str = Field(
        ...,
        max_length=320,
        description="Contact e-mail address",
    )
    customer_phone: str | None = Field(
        default=None,
        max_length=30,
        description="Optional contact phone number",
    )
    special_requests: str | None = Field(
        default=None,
        max_length=2000,
        description="Any special requests or notes from the customer",
    )

    @field_validator("customer_email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("A valid e-mail address is required.")
        return v

    @field_validator("end_date")
    @classmethod
    def end_date_must_be_after_start(cls, v: date, info: Any) -> date:
        # info.data contains already-validated fields
        start = info.data.get("start_date")
        if start is not None and v <= start:
            raise ValueError(
                f"end_date ({v}) must be strictly after start_date ({start})."
            )
        return v

    @field_validator("start_date")
    @classmethod
    def start_date_not_in_past(cls, v: date) -> date:
        from datetime import date as _date
        today = _date.today()
        if v < today:
            raise ValueError(
                f"start_date ({v}) cannot be in the past (today is {today})."
            )
        return v


class BookingCreate(BookingBase):
    """
    Schema used when a customer submits a booking request.

    Extra cross-field validation ensures:
    - end_date > start_date  (enforced in BookingBase)
    - guests <= yacht capacity  (enforced in validate_guests_against_capacity;
      requires the calling endpoint to inject `yacht_capacity` before validation,
      or the router can raise an HTTPException after fetching the yacht)
    """

    model_config = ConfigDict(from_attributes=True)

    # Optionally passed by the API layer so that the schema can self-validate.
    # The field is excluded from serialisation so it never leaks into responses.
    yacht_capacity: int | None = Field(
        default=None,
        exclude=True,
        description="Injected by the router for capacity validation; not persisted.",
    )

    @model_validator(mode="after")
    def validate_guests_against_capacity(self) -> "BookingCreate":
        if self.yacht_capacity is not None and self.guests > self.yacht_capacity:
            raise ValueError(
                f"Number of guests ({self.guests}) exceeds the yacht's maximum "
                f"capacity ({self.yacht_capacity})."
            )
        return self

    @model_validator(mode="after")
    def charter_duration_sanity_check(self) -> "BookingCreate":
        """Bookings must be at least 1 night and no more than 365 nights."""
        delta = (self.end_date - self.start_date).days
        if delta < 1:
            raise ValueError("Charter must be at least 1 night.")
        if delta > 365:
            raise ValueError("Charter cannot exceed 365 consecutive nights.")
        return self


class BookingRead(BookingBase):
    """Schema returned to clients — includes server-generated fields."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    status: BookingStatus
    total_price: Decimal = Field(
        ...,
        description="Total price calculated at the time of booking (USD)",
    )
    nights: int = Field(
        ...,
        ge=1,
        description="Number of charter nights",
    )
    created_at: datetime
    updated_at: datetime

    # Nested yacht summary for convenience
    yacht: YachtRead | None = None

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v),
        }


class BookingConfirmation(BaseModel):
    """
    Lightweight confirmation payload returned after a booking is successfully
    created or confirmed.  Safe to expose publicly — contains no PII beyond
    the reference number and masked email.
    """

    model_config = ConfigDict(from_attributes=True)

    booking_id: UUID = Field(..., description="Unique booking reference UUID")
    reference_code: str = Field(
        ...,
        description="Human-readable booking reference (e.g. AZS-2024-00123)",
    )
    status: BookingStatus
    yacht_name: str
    start_date: date
    end_date: date
    nights: int
    guests: int
    total_price: Decimal
    customer_name: str
    masked_email: str = Field(
        ...,
        description="Partially masked e-mail for display (e.g. j***@example.com)",
    )
    message: str = Field(
        default=(
            "Your booking request has been received. "
            "A confirmation e-mail will be sent shortly."
        )
    )

    @classmethod
    def from_booking_read(cls, booking: BookingRead, yacht_name: str, reference_code: str) -> "BookingConfirmation":
        """Factory helper to build a confirmation from a BookingRead instance."""
        email = booking.customer_email
        local, _, domain = email.partition("@")
        masked_local = local[0] + "***" if len(local) > 1 else "***"
        masked_email = f"{masked_local}@{domain}"

        nights = (booking.end_date - booking.start_date).days

        return cls(
            booking_id=booking.id,
            reference_code=reference_code,
            status=booking.status,
            yacht_name=yacht_name,
            start_date=booking.start_date,
            end_date=booking.end_date,
            nights=nights,
            guests=booking.guests,
            total_price=booking.total_price,
            customer_name=booking.customer_name,
            masked_email=masked_email,
        )

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v),
        }