# database/check_db.py

"""
Run this to verify your database
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from backend.app.database import SessionLocal
from backend.app.models import User, GenerationHistory, SubscriptionPlan
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def check_database():
    """Verify database contents"""
    db = SessionLocal()
    
    try:
        logger.info("=" * 60)
        logger.info("🔍 VERIFYING DATABASE")
        logger.info("=" * 60)
        
        # Check users
        user_count = db.query(User).count()
        logger.info(f"\n👤 Users: {user_count}")
        if user_count > 0:
            user = db.query(User).first()
            logger.info(f"   Sample: {user.username} ({user.email})")
        
        # Check generations
        gen_count = db.query(GenerationHistory).count()
        logger.info(f"\n🎨 Generations: {gen_count}")
        if gen_count > 0:
            recent = db.query(GenerationHistory).order_by(
                GenerationHistory.created_at.desc()
            ).first()
            logger.info(f"   Latest: {recent.media_type} - {recent.prompt[:30]}...")
        
        # Check plans
        plan_count = db.query(SubscriptionPlan).count()
        logger.info(f"\n📋 Plans: {plan_count}")
        
        # Final verdict
        logger.info("\n" + "=" * 60)
        if user_count > 0 and gen_count > 0:
            logger.info("✅ DATABASE IS READY!")
            logger.info("   Your database is properly set up.")
        else:
            logger.info("⚠️ DATABASE NEEDS DATA")
            logger.info("   Run seed_data.py to add sample data.")
        logger.info("=" * 60)
        
    except Exception as e:
        logger.error(f"❌ Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_database()