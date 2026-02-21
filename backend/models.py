import uuid
import enum
from datetime import datetime, date
from typing import Optional, List, Any

from sqlalchemy import (
    String,
    Text,
    Integer,
    Float,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Enum as SAEnum,
    JSON,
    Numeric,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class YachtType(str, enum.Enum):
    MOTOR = "motor"
    SAILING = "sailing"
    CATAMARAN = "catamaran"
    SUPERYACHT = "superyacht"
    GULET = "gulet"
    SPORT = "sport"


class BookingStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"
    REFUNDED = "refunded"


class Yacht(Base):
    __tablename__ = "yachts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    type: Mapped[YachtType] = mapped_column(
        SAEnum(YachtType, name="yacht_type", create_type=True),
        nullable=False,
        index=True,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    length_ft: Mapped[float] = mapped_column(Float, nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    cabins: Mapped[int] = mapped_column(Integer, nullable=False)
    speed_knots: Mapped[float] = mapped_column(Float, nullable=False)
    year_built: Mapped[int] = mapped_column(Integer, nullable=False)
    price_per_day: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, index=True)
    rating: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    location: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    image_seed: Mapped[str] = mapped_column(String(128), nullable=False)
    amenities: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True, default=list)
    is_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    # Relationships
    bookings: Mapped[List["Booking"]] = relationship(
        "Booking",
        back_populates="yacht",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    def __repr__(self) -> str:
        return f"<Yacht id={self.id} name={self.name!r} type={self.type.value}>"


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    yacht_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("yachts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    guest_name: Mapped[str] = mapped_column(String(255), nullable=False)
    guest_email: Mapped[str] = mapped_column(String(320), nullable=False, index=True)
    guest_phone: Mapped[str] = mapped_column(String(50), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    end_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    guests_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    special_requests: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    total_price: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    status: Mapped[BookingStatus] = mapped_column(
        SAEnum(BookingStatus, name="booking_status", create_type=True),
        nullable=False,
        default=BookingStatus.PENDING,
        index=True,
    )
    booking_ref: Mapped[str] = mapped_column(
        String(36),
        nullable=False,
        unique=True,
        index=True,
        default=lambda: str(uuid.uuid4()).upper()[:12],
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    # Relationships
    yacht: Mapped["Yacht"] = relationship(
        "Yacht",
        back_populates="bookings",
        lazy="selectin",
    )

    def __repr__(self) -> str:
        return (
            f"<Booking id={self.id} ref={self.booking_ref!r} "
            f"yacht_id={self.yacht_id} status={self.status.value}>"
        )