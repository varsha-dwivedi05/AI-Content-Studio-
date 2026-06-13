# database/create_db.py

"""
Run this FIRST to create your database
"""

import sys
import os

# Add backend to path so we can import models
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from backend.app.database import engine
from backend.app.models import Base
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def create_database():
    """Create all database tables"""
    try:
        logger.info("=" * 60)
        logger.info("🗄️  CREATING DATABASE")
        logger.info("=" * 60)
        
        # Create all tables
        Base.metadata.create_all(bind=engine)
        
        logger.info("✅ Database created successfully!")
        logger.info(f"📁 Location: {os.path.abspath('studio.db')}")
        logger.info("\n📋 Tables created:")
        for table in Base.metadata.tables.keys():
            logger.info(f"   • {table}")
        
        logger.info("\n" + "=" * 60)
        return True
        
    except Exception as e:
        logger.error(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    create_database()