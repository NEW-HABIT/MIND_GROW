"""
MindGrow Backend — SQLAlchemy Async Engine + Session (Neon DB)
"""

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from config import get_settings

settings = get_settings()

def get_engine(db_url: str):
    kwargs = {"echo": settings.app_env == "development"}
    if "sqlite" not in db_url:
        kwargs.update({"pool_size": 5, "max_overflow": 10, "pool_pre_ping": True})
    return create_async_engine(db_url, **kwargs)

try:
    engine = get_engine(settings.database_url)
except Exception:
    engine = get_engine("sqlite+aiosqlite:///./mindgrow.db")

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

# ── Base Model ────────────────────────────────────────────────
class Base(DeclarativeBase):
    pass


# ── FastAPI Dependency ────────────────────────────────────────
async def get_db() -> AsyncSession:
    """Yields a DB session; auto-closes on request end."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
