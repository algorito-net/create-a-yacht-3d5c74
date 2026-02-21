from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from math import ceil
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Yacht
from ..schemas import BookingStatus, YachtBase, YachtCategory

router = APIRouter(prefix="/api/yachts", tags=["yachts"])


# ---------------------------------------------------------------------------
# Inline Pydantic models
# ---------------------------------------------------------------------------


class YachtResponse(YachtBase):
    id: uuid.UUID
    is_available: bool
    year_built: int
    speed_knots: Decimal
    rating: Decimal
    reviews_count: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class YachtCreate(YachtBase):
    year_built: Optional[int] = None
    speed_knots: Optional[Decimal] = None
    hero_image_url: Optional[str] = None


class YachtUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    category: Optional[YachtCategory] = None
    description: Optional[str] = None
    length_m: Optional[Decimal] = None
    capacity: Optional[int] = None
    cabins: Optional[int] = None
    price_per_day: Optional[Decimal] = None
    location: Optional[str] = None
    hero_image_url: Optional[str] = None
    is_available: Optional[bool] = None
    year_built: Optional[int] = None
    speed_knots: Optional[Decimal] = None
    rating: Optional[Decimal] = None
    reviews_count: Optional[int] = None


class YachtListResponse(BaseModel):
    items: List[YachtResponse]
    total: int
    page: int
    page_size: int
    pages: int


# ---------------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------------

_SEED_YACHTS = [
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111101"),
        "name": "Azure Horizon",
        "slug": "azure-horizon",
        "category": YachtCategory.motor,
        "description": (
            "Azure Horizon is a stunning motor yacht offering unparalleled luxury along "
            "the breathtaking Dubrovnik coastline. With five elegantly appointed cabins, "
            "a spacious sundeck, and a professional crew, she is the perfect vessel for "
            "exploring the Dalmatian islands in style."
        ),
        "length_m": Decimal("24"),
        "capacity": 12,
        "cabins": 5,
        "price_per_day": Decimal("2800"),
        "location": "Dubrovnik, Croatia",
        "hero_image_url": "https://picsum.photos/seed/azure-horizon/1200/800",
        "is_available": True,
        "year_built": 2019,
        "speed_knots": Decimal("22"),
        "rating": Decimal("4.9"),
        "reviews_count": 87,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111102"),
        "name": "Serenity Now",
        "slug": "serenity-now",
        "category": YachtCategory.sailing,
        "description": (
            "Serenity Now is a classic sailing yacht that glides effortlessly through the "
            "iconic blue waters surrounding Santorini. Her three spacious cabins and "
            "intimate atmosphere make her an ideal choice for couples and small groups "
            "seeking an authentic Greek island sailing experience."
        ),
        "length_m": Decimal("18"),
        "capacity": 8,
        "cabins": 3,
        "price_per_day": Decimal("1200"),
        "location": "Santorini, Greece",
        "hero_image_url": "https://picsum.photos/seed/serenity-now/1200/800",
        "is_available": True,
        "year_built": 2017,
        "speed_knots": Decimal("10"),
        "rating": Decimal("4.7"),
        "reviews_count": 54,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111103"),
        "name": "Ocean Pearl",
        "slug": "ocean-pearl",
        "category": YachtCategory.catamaran,
        "description": (
            "Ocean Pearl is a modern catamaran that offers exceptional stability and space "
            "along the glamorous French Riviera. With four comfortable cabins and wide "
            "deck areas perfect for sunbathing, she combines comfort with performance for "
            "an unforgettable Mediterranean adventure."
        ),
        "length_m": Decimal("14"),
        "capacity": 10,
        "cabins": 4,
        "price_per_day": Decimal("1800"),
        "location": "French Riviera, France",
        "hero_image_url": "https://picsum.photos/seed/ocean-pearl/1200/800",
        "is_available": True,
        "year_built": 2020,
        "speed_knots": Decimal("12"),
        "rating": Decimal("4.8"),
        "reviews_count": 72,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111104"),
        "name": "Neptune's Crown",
        "slug": "neptunes-crown",
        "category": YachtCategory.superyacht,
        "description": (
            "Neptune's Crown is the pinnacle of maritime luxury, moored in the world-famous "
            "port of Monaco. At 52 metres, she features ten lavish staterooms, a beach club, "
            "helipad, and a fleet of water toys. Her full professional crew ensures every "
            "moment aboard is extraordinary."
        ),
        "length_m": Decimal("52"),
        "capacity": 20,
        "cabins": 10,
        "price_per_day": Decimal("12000"),
        "location": "Monaco",
        "hero_image_url": "https://picsum.photos/seed/neptunes-crown/1200/800",
        "is_available": True,
        "year_built": 2022,
        "speed_knots": Decimal("18"),
        "rating": Decimal("5.0"),
        "reviews_count": 31,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111105"),
        "name": "Adriatic Star",
        "slug": "adriatic-star",
        "category": YachtCategory.gulet,
        "description": (
            "Adriatic Star is a traditional wooden gulet handcrafted in Turkey and operating "
            "out of Split, Croatia. With six cabins and a generous deck space, she offers "
            "the quintessential Croatian island-hopping experience, combining traditional "
            "charm with modern comforts."
        ),
        "length_m": Decimal("22"),
        "capacity": 14,
        "cabins": 6,
        "price_per_day": Decimal("2200"),
        "location": "Split, Croatia",
        "hero_image_url": "https://picsum.photos/seed/adriatic-star/1200/800",
        "is_available": True,
        "year_built": 2016,
        "speed_knots": Decimal("9"),
        "rating": Decimal("4.6"),
        "reviews_count": 63,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111106"),
        "name": "Bella Vita",
        "slug": "bella-vita",
        "category": YachtCategory.motor,
        "description": (
            "Bella Vita epitomises Italian dolce vita along the dramatic Amalfi Coast. "
            "This sleek motor yacht can whisk you between Positano, Ravello, and Capri in "
            "style, with three well-appointed cabins and a sun-drenched aft deck perfect "
            "for alfresco dining."
        ),
        "length_m": Decimal("16"),
        "capacity": 8,
        "cabins": 3,
        "price_per_day": Decimal("1600"),
        "location": "Amalfi Coast, Italy",
        "hero_image_url": "https://picsum.photos/seed/bella-vita/1200/800",
        "is_available": True,
        "year_built": 2021,
        "speed_knots": Decimal("24"),
        "rating": Decimal("4.8"),
        "reviews_count": 48,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111107"),
        "name": "Caribbean Dream",
        "slug": "caribbean-dream",
        "category": YachtCategory.catamaran,
        "description": (
            "Caribbean Dream is a spacious catamaran perfectly suited to the crystal-clear "
            "waters and pristine beaches of the Bahamas. Five generous cabins, a flybridge, "
            "and an extensive array of water toys make her the ultimate family or group "
            "charter vessel."
        ),
        "length_m": Decimal("16"),
        "capacity": 12,
        "cabins": 5,
        "price_per_day": Decimal("2000"),
        "location": "Bahamas",
        "hero_image_url": "https://picsum.photos/seed/caribbean-dream/1200/800",
        "is_available": True,
        "year_built": 2018,
        "speed_knots": Decimal("13"),
        "rating": Decimal("4.7"),
        "reviews_count": 95,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111108"),
        "name": "Wind Dancer",
        "slug": "wind-dancer",
        "category": YachtCategory.sailing,
        "description": (
            "Wind Dancer is an agile sailing yacht perfectly sized for couples or a small "
            "group of friends exploring the vibrant Ibiza and Formentera islands. Her two "
            "cosy cabins and lively sailing performance make every day on the water an "
            "invigorating adventure."
        ),
        "length_m": Decimal("15"),
        "capacity": 6,
        "cabins": 2,
        "price_per_day": Decimal("900"),
        "location": "Ibiza, Spain",
        "hero_image_url": "https://picsum.photos/seed/wind-dancer/1200/800",
        "is_available": True,
        "year_built": 2015,
        "speed_knots": Decimal("11"),
        "rating": Decimal("4.5"),
        "reviews_count": 41,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111109"),
        "name": "Golden Fleece",
        "slug": "golden-fleece",
        "category": YachtCategory.superyacht,
        "description": (
            "Golden Fleece is a magnificent 38-metre superyacht that commands attention in "
            "the glamorous harbour of Mykonos. Eight sumptuously decorated staterooms, a "
            "Jacuzzi on the sundeck, and a dedicated beach club create an unmatched luxury "
            "experience in the heart of the Cyclades."
        ),
        "length_m": Decimal("38"),
        "capacity": 16,
        "cabins": 8,
        "price_per_day": Decimal("8500"),
        "location": "Mykonos, Greece",
        "hero_image_url": "https://picsum.photos/seed/golden-fleece/1200/800",
        "is_available": True,
        "year_built": 2023,
        "speed_knots": Decimal("16"),
        "rating": Decimal("4.9"),
        "reviews_count": 19,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111110"),
        "name": "Turquoise Dream",
        "slug": "turquoise-dream",
        "category": YachtCategory.gulet,
        "description": (
            "Turquoise Dream is a magnificent gulet offering the finest Blue Voyage "
            "experience along the turquoise waters of the Turkish Aegean. Seven spacious "
            "cabins, traditional wooden craftsmanship, and modern amenities combine to "
            "create an incomparable journey through the Bodrum Peninsula."
        ),
        "length_m": Decimal("28"),
        "capacity": 18,
        "cabins": 7,
        "price_per_day": Decimal("3200"),
        "location": "Bodrum, Turkey",
        "hero_image_url": "https://picsum.photos/seed/turquoise-dream/1200/800",
        "is_available": True,
        "year_built": 2017,
        "speed_knots": Decimal("8"),
        "rating": Decimal("4.6"),
        "reviews_count": 77,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111111"),
        "name": "Sea Spirit",
        "slug": "sea-spirit",
        "category": YachtCategory.motor,
        "description": (
            "Sea Spirit is a sophisticated motor yacht based in the vibrant city of Miami, "
            "offering exhilarating day trips to the Florida Keys or multi-day Bahamas "
            "crossings. Four well-appointed cabins and a spacious cockpit ensure her guests "
            "travel in comfort and style."
        ),
        "length_m": Decimal("20"),
        "capacity": 10,
        "cabins": 4,
        "price_per_day": Decimal("2400"),
        "location": "Miami, Florida",
        "hero_image_url": "https://picsum.photos/seed/sea-spirit/1200/800",
        "is_available": True,
        "year_built": 2020,
        "speed_knots": Decimal("28"),
        "rating": Decimal("4.7"),
        "reviews_count": 56,
    },
    {
        "id": uuid.UUID("11111111-1111-1111-1111-111111111112"),
        "name": "Aegean Princess",
        "slug": "aegean-princess",
        "category": YachtCategory.sailing,
        "description": (
            "Aegean Princess is an intimate sailing yacht ideal for couples or a small "
            "family seeking to explore the historic waters around Athens and the Saronic "
            "Gulf. Her single well-appointed cabin and easy handling make her a joy to "
            "sail across some of Greece's most storied seas."
        ),
        "length_m": Decimal("12"),
        "capacity": 4,
        "cabins": 1,
        "price_per_day": Decimal("650"),
        "location": "Athens, Greece",
        "hero_image_url": "https://picsum.photos/seed/aegean-princess/1200/800",
        "is_available": True,
        "year_built": 2015,
        "speed_knots": Decimal("9"),
        "rating": Decimal("4.4"),
        "reviews_count": 33,
    },
]


async def seed_yachts(db: AsyncSession) -> None:
    """Insert the 12 sample yachts when the table is empty."""
    result = await db.execute(select(func.count()).select_from(Yacht))
    count = result.scalar_one()
    if count > 0:
        return

    now = datetime.utcnow()
    for data in _SEED_YACHTS:
        yacht = Yacht(
            **data,
            created_at=now,
            updated_at=now,
        )
        db.add(yacht)

    await db.commit()


# ---------------------------------------------------------------------------
# Startup seed
# ---------------------------------------------------------------------------


@router.on_event("startup")
async def startup_seed() -> None:
    """Run seed on application startup; imports session lazily to avoid circular imports."""
    from ..database import async_session_maker

    async with async_session_maker() as db:
        await seed_yachts(db)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.get(
    "",
    response_model=YachtListResponse,
    summary="List yachts with optional filters and pagination",
)
async def list_yachts(
    category: Optional[YachtCategory] = Query(
        None, description="Filter by yacht category"
    ),
    location: Optional[str] = Query(
        None, description="Filter by location (case-insensitive substring match)"
    ),
    min_price: Optional[Decimal] = Query(
        None, ge=0, description="Minimum price per day (USD)"
    ),
    max_price: Optional[Decimal] = Query(
        None, ge=0, description="Maximum price per day (USD)"
    ),
    capacity: Optional[int] = Query(
        None, ge=1, description="Minimum required guest capacity"
    ),
    is_available: Optional[bool] = Query(
        None, description="Filter by availability status"
    ),
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(12, ge=1, le=50, description="Number of results per page"),
    db: AsyncSession = Depends(get_db),
) -> YachtListResponse:
    stmt = select(Yacht)

    if category is not None:
        stmt = stmt.where(Yacht.category == category)
    if location is not None:
        stmt = stmt.where(Yacht.location.ilike(f"%{location}%"))
    if min_price is not None:
        stmt = stmt.where(Yacht.price_per_day >= min_price)
    if max_price is not None:
        stmt = stmt.where(Yacht.price_per_day <= max_price)
    if capacity is not None:
        stmt = stmt.where(Yacht.capacity >= capacity)
    if is_available is not None:
        stmt = stmt.where(Yacht.is_available == is_available)

    # Total count via subquery so filters are respected
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_result = await db.execute(count_stmt)
    total: int = total_result.scalar_one()

    # Ordering + pagination
    stmt = stmt.order_by(Yacht.rating.desc(), Yacht.created_at.desc())
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(stmt)
    yachts = result.scalars().all()

    pages = ceil(total / page_size) if total > 0 else 1

    return YachtListResponse(
        items=[YachtResponse.model_validate(y) for y in yachts],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get(
    "/{yacht_id}",
    response_model=YachtResponse,
    summary="Retrieve a single yacht by its UUID",
)
async def get_yacht(
    yacht_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> YachtResponse:
    result = await db.execute(select(Yacht).where(Yacht.id == yacht_id))
    yacht = result.scalar_one_or_none()

    if yacht is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Yacht with id '{yacht_id}' not found.",
        )

    return YachtResponse.model_validate(yacht)


@router.post(
    "",
    response_model=YachtResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new yacht listing (admin)",
)
async def create_yacht(
    payload: YachtCreate,
    db: AsyncSession = Depends(get_db),
) -> YachtResponse:
    data = payload.model_dump(exclude_unset=False)

    # Auto-derive slug from name when not supplied
    if not data.get("slug") and data.get("name"):
        data["slug"] = data["name"].lower().replace(" ", "-")

    now = datetime.utcnow()
    yacht = Yacht(
        id=uuid.uuid4(),
        **data,
        created_at=now,
        updated_at=now,
    )
    db.add(yacht)

    try:
        await db.commit()
        await db.refresh(yacht)
    except Exception as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return YachtResponse.model_validate(yacht)


@router.put(
    "/{yacht_id}",
    response_model=YachtResponse,
    summary="Update an existing yacht (admin)",
)
async def update_yacht(
    yacht_id: uuid.UUID,
    payload: YachtUpdate,
    db: AsyncSession = Depends(get_db),
) -> YachtResponse:
    result = await db.execute(select(Yacht).where(Yacht.id == yacht_id))
    yacht = result.scalar_one_or_none()

    if yacht is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Yacht with id '{yacht_id}' not found.",
        )

    update_data = payload.model_dump(exclude_unset=True)

    # Keep slug in sync when name changes without an explicit slug
    if "name" in update_data and "slug" not in update_data:
        update_data["slug"] = update_data["name"].lower().replace(" ", "-")

    for field, value in update_data.items():
        setattr(yacht, field, value)

    yacht.updated_at = datetime.utcnow()

    try:
        await db.commit()
        await db.refresh(yacht)
    except Exception as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return YachtResponse.model_validate(yacht)


@router.delete(
    "/{yacht_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Permanently delete a yacht (admin)",
)
async def delete_yacht(
    yacht_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> None:
    result = await db.execute(select(Yacht).where(Yacht.id == yacht_id))
    yacht = result.scalar_one_or_none()

    if yacht is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Yacht with id '{yacht_id}' not found.",
        )

    try:
        await db.delete(yacht)
        await db.commit()
    except Exception as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc