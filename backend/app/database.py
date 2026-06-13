"""
Database Configuration Module
============================
Sets up SQLAlchemy database connection, session management, and base models.
Supports SQLite (development) and PostgreSQL (production).
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
import os
from dotenv import load_dotenv
import logging

# Load environment variables
load_dotenv()

# Setup logging
logger = logging.getLogger(__name__)

# ==================== DATABASE URL CONFIGURATION ====================

# Get database URL from environment or use SQLite default
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///../database/studio.db")


# For SQLite, add connection arguments to allow multiple threads
if DATABASE_URL.startswith("sqlite"):
    engine_args = {
        "connect_args": {"check_same_thread": False},
        "poolclass": StaticPool,  # SQLite specific
        "echo": os.getenv("SQL_ECHO", "False").lower() == "true",  # Log SQL queries
    }
    logger.info(f"🗄️ Using SQLite database: {DATABASE_URL}")
else:
    # PostgreSQL or other databases
    engine_args = {
        "pool_size": int(os.getenv("DB_POOL_SIZE", "5")),
        "max_overflow": int(os.getenv("DB_MAX_OVERFLOW", "10")),
        "pool_pre_ping": True,  # Verify connections before using
        "pool_recycle": 3600,  # Recycle connections after 1 hour
        "echo": os.getenv("SQL_ECHO", "False").lower() == "true",
    }
    logger.info(f"🗄️ Using production database: {DATABASE_URL.split('@')[0].split('://')[0]} database")

# ==================== CREATE ENGINE ====================

try:
    engine = create_engine(
        DATABASE_URL,
        **engine_args
    )
    logger.info("✅ Database engine created successfully")
except Exception as e:
    logger.error(f"❌ Failed to create database engine: {e}")
    raise

# ==================== CREATE SESSION LOCAL ====================

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# ==================== CREATE BASE CLASS ====================

Base = declarative_base()
Base.metadata.naming_convention = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s"
}

# ==================== DATABASE UTILITY FUNCTIONS ====================

def get_db():
    """
    Dependency function to get database session.
    Use this in FastAPI endpoints with Depends(get_db)
    
    Example:
        @app.get("/users")
        def get_users(db: Session = Depends(get_db)):
            return db.query(User).all()
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Initialize database by creating all tables.
    Call this on application startup.
    """
    try:
        # Import all models here to ensure they are registered with Base
        from .models import (
            User, GenerationHistory, GenerationFeedback, 
            UserAPIKey, UserSettings, SubscriptionPlan, 
            UserSubscription, SavedPrompt, APIUsageLog
        )
        
        # Create tables
        Base.metadata.create_all(bind=engine)
        logger.info("✅ All database tables created/verified successfully")
        
        # Log table count
        table_count = len(Base.metadata.tables)
        logger.info(f"📊 {table_count} tables configured")
        
    except Exception as e:
        logger.error(f"❌ Failed to initialize database: {e}")
        raise


def drop_all_tables():
    """
    Drop all database tables.
    WARNING: This will delete ALL data! Use only for testing.
    """
    confirm = os.getenv("CONFIRM_DROP_TABLES", "False").lower() == "true"
    if not confirm:
        logger.warning("⚠️ Table drop prevented. Set CONFIRM_DROP_TABLES=true to enable")
        return False
    
    try:
        Base.metadata.drop_all(bind=engine)
        logger.warning("⚠️ All database tables dropped!")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to drop tables: {e}")
        return False


def check_db_connection():
    """
    Check if database connection is working.
    Returns True if connected, False otherwise.
    """
    try:
        # Try to connect and execute a simple query
        with engine.connect() as conn:
            if DATABASE_URL.startswith("sqlite"):
                conn.execute("SELECT 1")
            else:
                conn.execute("SELECT 1")
        logger.info("✅ Database connection successful")
        return True
    except Exception as e:
        logger.error(f"❌ Database connection failed: {e}")
        return False


def get_db_stats():
    """
    Get database statistics.
    Returns dict with database info.
    """
    stats = {
        "url": DATABASE_URL.split('@')[0].split('://')[0] + "://***",  # Hide credentials
        "type": "sqlite" if DATABASE_URL.startswith("sqlite") else "postgresql",
        "tables": list(Base.metadata.tables.keys()),
        "connected": check_db_connection(),
    }
    
    # Get table row counts if connected
    if stats["connected"] and not DATABASE_URL.startswith("sqlite"):
        try:
            from sqlalchemy import func
            db = SessionLocal()
            for table_name in Base.metadata.tables.keys():
                table = Base.metadata.tables[table_name]
                count = db.execute(func.count(table.c.id)).scalar()
                stats[f"{table_name}_count"] = count
            db.close()
        except:
            pass
    
    return stats


def backup_database(backup_path: str = None):
    """
    Create a backup of the database.
    Only works for SQLite.
    """
    if not DATABASE_URL.startswith("sqlite"):
        logger.warning("⚠️ Backup only supported for SQLite")
        return False
    
    import shutil
    from datetime import datetime
    
    try:
        # Get database file path
        db_path = DATABASE_URL.replace("sqlite:///", "")
        
        if not os.path.exists(db_path):
            logger.error(f"❌ Database file not found: {db_path}")
            return False
        
        # Create backup path
        if not backup_path:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_path = f"backups/studio_backup_{timestamp}.db"
        
        # Create backups directory if it doesn't exist
        os.makedirs(os.path.dirname(backup_path), exist_ok=True)
        
        # Copy database file
        shutil.copy2(db_path, backup_path)
        logger.info(f"✅ Database backed up to: {backup_path}")
        return True
        
    except Exception as e:
        logger.error(f"❌ Backup failed: {e}")
        return False


def optimize_database():
    """
    Optimize database (VACUUM for SQLite).
    """
    try:
        if DATABASE_URL.startswith("sqlite"):
            with engine.connect() as conn:
                conn.execute("VACUUM")
            logger.info("✅ Database optimized (VACUUM completed)")
        else:
            # PostgreSQL: ANALYZE
            with engine.connect() as conn:
                conn.execute("ANALYZE")
            logger.info("✅ Database optimized (ANALYZE completed)")
        return True
    except Exception as e:
        logger.error(f"❌ Database optimization failed: {e}")
        return False


# ==================== INITIALIZATION ON IMPORT ====================

# Check connection on import
if check_db_connection():
    logger.info("✅ Database ready to use")
else:
    logger.warning("⚠️ Database not connected - will retry on first request")

# Export commonly used items
__all__ = [
    "engine",
    "SessionLocal",
    "Base",
    "get_db",
    "init_db",
    "drop_all_tables",
    "check_db_connection",
    "get_db_stats",
    "backup_database",
    "optimize_database"
]