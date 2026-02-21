"""
AzureSail Yacht Rental — Async Database Configuration
SQLAlchemy async engine, session factory, declarative base, and FastAPI dependency.
"""

import logging
from collections.abc import AsyncGenerator
from typing import Any

from sqlalchemy import event, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import (
    AsyncConnection,
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase, MappedColumn, declared_attr
from sqlalchemy.pool import NullPool, AsyncAdaptedQueuePool

from app.config import settings

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Declarative Base
# ---------------------------------------------------------------------------

class Base(DeclarativeBase):
    """
    Project-wide SQLAlchemy declarative base.

    All ORM model classes must inherit from this Base.
    Provides automatic __tablename__ generation from the class name
    and a common repr helper.
    """

    @declared_attr.directive
    @classmethod
    def __tablename__(cls) -> str:  # type: ignore[override]
        """
        Derive table name automatically from the class name.
        E.g.  ``YachtListing``  →  ``yacht_listings``
              ``BookingRequest`` →  ``booking_requests``
        """
        import re

        name = cls.__name__
        # Insert underscore before each uppercase letter that follows a lowercase letter
        name = re.sub(r"(?<=[a-z0-9])([A-Z])", r"_\1", name)
        return name.lower() + "s"

    def __repr__(self) -> str:  # pragma: no cover
        cols = ", ".join(
            f"{col.key}={getattr(self, col.key)!r}"
            for col in self.__table__.columns  # type: ignore[attr-defined]
            if col.primary_key
        )
        return f"<{self.__class__.__name__}({cols})>"

    def to_dict(self) -> dict[str, Any]:
        """Serialize model instance to a plain dictionary."""
        return {
            col.name: getattr(self, col.name)
            for col in self.__table__.columns  # type: ignore[attr-defined]
        }


# ---------------------------------------------------------------------------
# Engine factory
# ---------------------------------------------------------------------------

def _build_engine() -> AsyncEngine:
    """
    Create and configure the async SQLAlchemy engine backed by asyncpg.

    Connection pool is tuned for a mid-traffic production deployment:
    - pool_size        : sustained concurrent connections kept alive
    - max_overflow     : burst connections allowed above pool_size
    - pool_pre_ping    : validates connections before checkout (avoids stale)
    - pool_recycle     : recycles connections older than 30 min (avoids NAT drops)
    - connect_args     : asyncpg-specific tuning (statement cache, timeouts)
    """

    # Use NullPool in test / CI environments so no connections linger.
    pool_class: type = (
        NullPool if settings.TESTING else AsyncAdaptedQueuePool
    )

    connect_args: dict[str, Any] = {
        # Asyncpg: cache up to N prepared statements per connection.
        "statement_cache_size": 100,
        # Asyncpg: TCP-level connection timeout (seconds).
        "timeout": 10,
        # Asyncpg: time to wait acquiring a connection from the pool (seconds).
        "command_timeout": 30,
        # Ensure the server uses UTC for all timestamp operations.
        "server_settings": {
            "timezone": "UTC",
            "application_name": "azuresail-backend",
        },
    }

    engine_kwargs: dict[str, Any] = dict(
        url=settings.ASYNC_DATABASE_URL,
        echo=settings.DATABASE_ECHO,
        echo_pool=settings.DATABASE_ECHO,
        future=True,
        poolclass=pool_class,
        connect_args=connect_args,
    )

    if pool_class is not NullPool:
        engine_kwargs.update(
            pool_size=settings.DB_POOL_SIZE,
            max_overflow=settings.DB_MAX_OVERFLOW,
            pool_pre_ping=True,
            pool_recycle=1800,  # 30 minutes
            pool_timeout=30,
        )

    engine = create_async_engine(**engine_kwargs)

    # Log every checkout / checkin at DEBUG level for diagnosing pool exhaustion.
    @event.listens_for(engine.sync_engine, "checkout")
    def _on_checkout(dbapi_conn: Any, conn_record: Any, conn_proxy: Any) -> None:
        logger.debug("DB pool: connection checked out (id=%s)", id(dbapi_conn))

    @event.listens_for(engine.sync_engine, "checkin")
    def _on_checkin(dbapi_conn: Any, conn_record: Any) -> None:
        logger.debug("DB pool: connection returned (id=%s)", id(dbapi_conn))

    return engine


# Module-level singletons — created once at import time.
engine: AsyncEngine = _build_engine()

AsyncSessionLocal: async_sessionmaker[AsyncSession] = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,  # Keeps attributes accessible after commit without re-query.
)


# ---------------------------------------------------------------------------
# Database initialisation
# ---------------------------------------------------------------------------

async def init_db() -> None:
    """
    Create all database tables defined on ``Base.metadata``.

    Called once at application startup (``lifespan`` hook in main.py).
    In production you should prefer running Alembic migrations; this function
    acts as a fallback / convenience for fresh environments and integration tests.
    """
    logger.info("Initialising database schema …")
    try:
        async with engine.begin() as conn:
            # Verify connectivity before attempting DDL.
            await conn.execute(text("SELECT 1"))
            logger.debug("Database connectivity verified.")

            # Create schema objects that don't already exist.
            await conn.run_sync(Base.metadata.create_all)

        logger.info("Database schema initialised successfully.")
    except SQLAlchemyError as exc:
        logger.critical(
            "Failed to initialise database schema: %s",
            exc,
            exc_info=True,
        )
        raise


async def drop_db() -> None:
    """
    Drop **all** tables — intended for test teardown only.

    Never call this in production code.
    """
    logger.warning("Dropping all database tables — this is destructive!")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    logger.warning("All tables dropped.")


async def check_db_health() -> bool:
    """
    Lightweight health-check used by the ``/health`` endpoint.

    Returns ``True`` if the database responds within the configured timeout,
    ``False`` otherwise (does not raise).
    """
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        return True
    except Exception as exc:  # noqa: BLE001
        logger.error("Database health-check failed: %s", exc)
        return False


# ---------------------------------------------------------------------------
# FastAPI dependency
# ---------------------------------------------------------------------------

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI async generator dependency that yields a database session.

    Usage in a route::

        @router.get("/yachts")
        async def list_yachts(db: AsyncSession = Depends(get_db)):
            result = await db.execute(select(Yacht))
            return result.scalars().all()

    The session is always closed (and the transaction rolled back on error)
    after the request completes, even if an exception is raised.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except SQLAlchemyError as exc:
            await session.rollback()
            logger.error(
                "Database error during request — transaction rolled back: %s",
                exc,
                exc_info=True,
            )
            raise
        except Exception:
            # Roll back on any unexpected exception so no partial writes survive.
            await session.rollback()
            raise
        finally:
            await session.close()


# ---------------------------------------------------------------------------
# Context-manager helper (useful outside of FastAPI's DI system)
# ---------------------------------------------------------------------------

class DatabaseSession:
    """
    Async context manager that wraps ``AsyncSessionLocal``.

    Handy for background tasks, CLI scripts, and Celery workers that live
    outside the FastAPI dependency-injection system::

        async with DatabaseSession() as db:
            result = await db.execute(select(Booking))
            bookings = result.scalars().all()
    """

    def __init__(self) -> None:
        self._session: AsyncSession | None = None

    async def __aenter__(self) -> AsyncSession:
        self._session = AsyncSessionLocal()
        return self._session

    async def __aexit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> None:
        if self._session is None:
            return
        try:
            if exc_type is None:
                await self._session.commit()
            else:
                await self._session.rollback()
        finally:
            await self._session.close()
            self._session = None