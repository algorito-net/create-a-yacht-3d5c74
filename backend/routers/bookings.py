from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, EmailStr, Field, model_validator
from sqlalchemy import select, and_, or_, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Booking, Yacht

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


# ─── Schemas ──────────────────────────────────────────────────────────────────


class BookingCreate(BaseModel):
    yacht_id: int
    guest_name: str = Field(..., min_length=2, max_length=120)
    guest_email: EmailStr
    guest_phone: Optional[str] = Field(None, max_length=30)
    start_date: date
    end_date: date
    num_guests: int = Field(..., ge=1)
    special_requests: Optional[str] = Field(None, max_length=1000)

    @model_validator(mode="after")
    def validate_dates(self) -> "BookingCreate":
        if self.end_date <= self.start_date:
            raise ValueError("end_date must be after start_date")
        if self.start_date < date.today():
            raise ValueError("start_date cannot be in the past")
        return self


class BookingOut(BaseModel):
    id: int
    booking_ref: str
    yacht_id: int
    yacht_name: Optional[str] = None
    guest_name: str
    guest_email: str
    guest_phone: Optional[str]
    start_date: date
    end_date: date
    num_guests: int
    total_price: float
    status: str
    special_requests: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class BookingListOut(BaseModel):
    total: int
    page: int
    page_size: int
    results: List[BookingOut]


# ─── Helpers ──────────────────────────────────────────────────────────────────


def _generate_booking_ref() -> str:
    """Generate a human-readable booking reference with a UUID prefix."""
    short = uuid.uuid4().hex[:8].upper()
    return f"YR-{short}"


async def _check_availability(
    db: AsyncSession,
    yacht_id: int,
    start_date: date,
    end_date: date,
    exclude_booking_id: Optional[int] = None,
) -> bool:
    """
    Returns True if the yacht is available for the requested date range.
    A conflict exists when an existing *confirmed* or *pending* booking overlaps:
        existing.start_date < requested.end_date
        AND existing.end_date > requested.start_date
    """
    stmt = select(func.count(Booking.id)).where(
        and_(
            Booking.yacht_id == yacht_id,
            Booking.status.in_(["pending", "confirmed"]),
            Booking.start_date < end_date,
            Booking.end_date > start_date,
        )
    )
    if exclude_booking_id is not None:
        stmt = stmt.where(Booking.id != exclude_booking_id)

    result = await db.execute(stmt)
    count = result.scalar_one()
    return count == 0


async def _get_yacht_or_404(db: AsyncSession, yacht_id: int) -> Yacht:
    result = await db.execute(select(Yacht).where(Yacht.id == yacht_id))
    yacht = result.scalar_one_or_none()
    if yacht is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Yacht with id={yacht_id} not found.",
        )
    return yacht


def _calculate_total_price(price_per_day: float, start_date: date, end_date: date) -> float:
    days = (end_date - start_date).days
    return round(price_per_day * days, 2)


def _booking_to_out(booking: Booking, yacht_name: Optional[str] = None) -> BookingOut:
    return BookingOut(
        id=booking.id,
        booking_ref=booking.booking_ref,
        yacht_id=booking.yacht_id,
        yacht_name=yacht_name or getattr(booking, "_yacht_name", None),
        guest_name=booking.guest_name,
        guest_email=booking.guest_email,
        guest_phone=booking.guest_phone,
        start_date=booking.start_date,
        end_date=booking.end_date,
        num_guests=booking.num_guests,
        total_price=float(booking.total_price),
        status=booking.status,
        special_requests=booking.special_requests,
        created_at=booking.created_at,
    )


# ─── Endpoints ────────────────────────────────────────────────────────────────


@router.post(
    "",
    response_model=BookingOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new booking",
)
async def create_booking(
    payload: BookingCreate,
    db: AsyncSession = Depends(get_db),
) -> BookingOut:
    """
    Create a new yacht booking.

    - Validates that the yacht exists and is active.
    - Checks for date-range conflicts against existing confirmed/pending bookings.
    - Returns **409 Conflict** if dates overlap with an existing reservation.
    - Calculates `total_price` automatically from `price_per_day × nights`.
    - Generates a unique `booking_ref` in the format `YR-XXXXXXXX`.
    """
    yacht = await _get_yacht_or_404(db, payload.yacht_id)

    if not yacht.is_available:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This yacht is currently not available for rental.",
        )

    if payload.num_guests > yacht.capacity:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Number of guests ({payload.num_guests}) exceeds "
                f"yacht capacity ({yacht.capacity})."
            ),
        )

    available = await _check_availability(
        db, payload.yacht_id, payload.start_date, payload.end_date
    )
    if not available:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "The yacht is already booked for the requested dates. "
                "Please choose different dates."
            ),
        )

    total_price = _calculate_total_price(
        float(yacht.price_per_day), payload.start_date, payload.end_date
    )

    booking_ref = _generate_booking_ref()
    # Ensure uniqueness (extremely unlikely collision but handled gracefully)
    for _ in range(5):
        existing = await db.execute(
            select(Booking).where(Booking.booking_ref == booking_ref)
        )
        if existing.scalar_one_or_none() is None:
            break
        booking_ref = _generate_booking_ref()

    booking = Booking(
        booking_ref=booking_ref,
        yacht_id=payload.yacht_id,
        guest_name=payload.guest_name,
        guest_email=payload.guest_email,
        guest_phone=payload.guest_phone,
        start_date=payload.start_date,
        end_date=payload.end_date,
        num_guests=payload.num_guests,
        total_price=total_price,
        status="pending",
        special_requests=payload.special_requests,
    )

    db.add(booking)
    await db.commit()
    await db.refresh(booking)

    return _booking_to_out(booking, yacht_name=yacht.name)


@router.get(
    "/{booking_ref}",
    response_model=BookingOut,
    summary="Retrieve a booking by reference",
)
async def get_booking_by_ref(
    booking_ref: str,
    db: AsyncSession = Depends(get_db),
) -> BookingOut:
    """
    Look up a single booking by its human-readable reference (e.g. `YR-3F9A1B2C`).

    Returns **404** if no matching booking is found.
    """
    stmt = (
        select(Booking, Yacht.name.label("yacht_name"))
        .join(Yacht, Booking.yacht_id == Yacht.id, isouter=True)
        .where(Booking.booking_ref == booking_ref.upper())
    )
    result = await db.execute(stmt)
    row = result.first()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Booking with reference '{booking_ref}' not found.",
        )

    booking, yacht_name = row
    return _booking_to_out(booking, yacht_name=yacht_name)


@router.get(
    "",
    response_model=BookingListOut,
    summary="[Admin] List all bookings with optional status filter",
)
async def list_bookings(
    status_filter: Optional[str] = Query(
        None,
        alias="status",
        description="Filter by booking status: pending | confirmed | cancelled | completed",
        pattern="^(pending|confirmed|cancelled|completed)$",
    ),
    yacht_id: Optional[int] = Query(None, description="Filter by yacht ID"),
    guest_email: Optional[str] = Query(None, description="Filter by guest e-mail (exact)"),
    start_after: Optional[date] = Query(None, description="Only bookings starting on or after this date"),
    start_before: Optional[date] = Query(None, description="Only bookings starting on or before this date"),
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(20, ge=1, le=100, description="Results per page"),
    db: AsyncSession = Depends(get_db),
) -> BookingListOut:
    """
    **Admin endpoint** — returns a paginated list of all bookings.

    Supports filtering by:
    - `status` — `pending`, `confirmed`, `cancelled`, or `completed`
    - `yacht_id` — specific yacht
    - `guest_email` — exact e-mail match
    - `start_after` / `start_before` — date range for `start_date`

    Results are ordered by `created_at` descending (newest first).
    """
    filters = []

    if status_filter:
        filters.append(Booking.status == status_filter)
    if yacht_id is not None:
        filters.append(Booking.yacht_id == yacht_id)
    if guest_email:
        filters.append(Booking.guest_email == guest_email.lower())
    if start_after:
        filters.append(Booking.start_date >= start_after)
    if start_before:
        filters.append(Booking.start_date <= start_before)

    base_where = and_(*filters) if filters else True  # type: ignore[arg-type]

    # Total count
    count_stmt = select(func.count(Booking.id)).where(base_where)
    total: int = (await db.execute(count_stmt)).scalar_one()

    # Paginated rows with yacht name via join
    offset = (page - 1) * page_size
    data_stmt = (
        select(Booking, Yacht.name.label("yacht_name"))
        .join(Yacht, Booking.yacht_id == Yacht.id, isouter=True)
        .where(base_where)
        .order_by(Booking.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    rows = (await db.execute(data_stmt)).all()

    results = [_booking_to_out(booking, yacht_name=yacht_name) for booking, yacht_name in rows]

    return BookingListOut(
        total=total,
        page=page,
        page_size=page_size,
        results=results,
    )


@router.patch(
    "/{booking_ref}/cancel",
    response_model=BookingOut,
    summary="Cancel an existing booking",
)
async def cancel_booking(
    booking_ref: str,
    db: AsyncSession = Depends(get_db),
) -> BookingOut:
    """
    Cancel a booking by reference.

    - Returns **404** if the booking does not exist.
    - Returns **409** if the booking is already cancelled or completed.
    """
    stmt = (
        select(Booking, Yacht.name.label("yacht_name"))
        .join(Yacht, Booking.yacht_id == Yacht.id, isouter=True)
        .where(Booking.booking_ref == booking_ref.upper())
    )
    result = await db.execute(stmt)
    row = result.first()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Booking with reference '{booking_ref}' not found.",
        )

    booking, yacht_name = row

    if booking.status in ("cancelled", "completed"):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot cancel a booking that is already '{booking.status}'.",
        )

    booking.status = "cancelled"
    await db.commit()
    await db.refresh(booking)

    return _booking_to_out(booking, yacht_name=yacht_name)


@router.patch(
    "/{booking_ref}/confirm",
    response_model=BookingOut,
    summary="[Admin] Confirm a pending booking",
)
async def confirm_booking(
    booking_ref: str,
    db: AsyncSession = Depends(get_db),
) -> BookingOut:
    """
    **Admin endpoint** — confirm a pending booking.

    - Returns **404** if the booking does not exist.
    - Returns **409** if the booking is not in `pending` state.
    """
    stmt = (
        select(Booking, Yacht.name.label("yacht_name"))
        .join(Yacht, Booking.yacht_id == Yacht.id, isouter=True)
        .where(Booking.booking_ref == booking_ref.upper())
    )
    result = await db.execute(stmt)
    row = result.first()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Booking with reference '{booking_ref}' not found.",
        )

    booking, yacht_name = row

    if booking.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Only pending bookings can be confirmed. Current status: '{booking.status}'.",
        )

    booking.status = "confirmed"
    await db.commit()
    await db.refresh(booking)

    return _booking_to_out(booking, yacht_name=yacht_name)