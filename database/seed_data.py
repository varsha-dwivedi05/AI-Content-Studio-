# database/seed_data.py

"""
Run this SECOND to add sample data
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from backend.app.database import SessionLocal
from backend.app.models import (
    User, SubscriptionPlan, UserSettings, 
    GenerationHistory, GenerationFeedback
)
from backend.app.routes.auth import get_password_hash
from datetime import datetime, timedelta
import random
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def seed_database():
    """Add sample data to database"""
    db = SessionLocal()
    
    try:
        logger.info("=" * 60)
        logger.info("🌱 ADDING SAMPLE DATA")
        logger.info("=" * 60)
        
        # ===== 1. SUBSCRIPTION PLANS =====
        logger.info("\n📋 Creating subscription plans...")
        plans = [
            SubscriptionPlan(
                name="Free",
                description="Basic plan - 50 texts, 20 images, 5 videos/month",
                text_generations_per_month=50,
                image_generations_per_month=20,
                video_generations_per_month=5,
                price_monthly=0.0,
                can_download=True
            ),
            SubscriptionPlan(
                name="Pro", 
                description="Pro plan - 500 texts, 200 images, 50 videos/month",
                text_generations_per_month=500,
                image_generations_per_month=200,
                video_generations_per_month=50,
                price_monthly=19.99,
                can_download=True,
                can_use_premium_models=True
            ),
        ]
        
        for plan in plans:
            existing = db.query(SubscriptionPlan).filter(
                SubscriptionPlan.name == plan.name
            ).first()
            if not existing:
                db.add(plan)
                logger.info(f"   ✅ Added: {plan.name}")
        
        db.commit()
        
        # ===== 2. TEST USER =====
        logger.info("\n👤 Creating test user...")
        test_user = User(
            username="testuser",
            email="test@example.com", 
            hashed_password=get_password_hash("password123"),
            full_name="Test User",
            is_active=True,
            is_verified=True
        )
        
        existing = db.query(User).filter(User.username == "testuser").first()
        if not existing:
            db.add(test_user)
            db.commit()
            db.refresh(test_user)
            logger.info(f"   ✅ Created: {test_user.username}")
            logger.info(f"      Password: password123")
        else:
            test_user = existing
            logger.info(f"   ✅ Already exists: {test_user.username}")
        
        # ===== 3. USER SETTINGS =====
        logger.info("\n⚙️ Creating user settings...")
        settings = UserSettings(
            user_id=test_user.id,
            default_text_style="creative",
            default_temperature=0.7,
            theme="dark"
        )
        
        existing = db.query(UserSettings).filter(
            UserSettings.user_id == test_user.id
        ).first()
        if not existing:
            db.add(settings)
            db.commit()
            logger.info(f"   ✅ Settings created")
        
        # ===== 4. SAMPLE GENERATIONS =====
        logger.info("\n🎨 Creating sample generations...")
        
        samples = [
            ("text", "Write a story about a robot learning to paint", "gpt-4"),
            ("text", "Explain quantum computing simply", "gpt-3.5"),
            ("image", "Sunset over cyberpunk city", "stable-diffusion"),
            ("image", "Cat wearing wizard hat", "dall-e"),
            ("video", "Butterfly in garden", "kling-v1"),
            ("video", "Waves on beach", "runway-gen2"),
        ]
        
        for i, (media, prompt, model) in enumerate(samples):
            gen = GenerationHistory(
                user_id=test_user.id,
                prompt=prompt,
                media_type=media,
                model_used=model,
                status="completed",
                created_at=datetime.now() - timedelta(days=random.randint(0, 10))
            )
            db.add(gen)
            db.commit()
            
            if i % 2 == 0:
                feedback = GenerationFeedback(
                    generation_id=gen.id,
                    rating=random.randint(4, 5),
                    is_favorite=random.choice([True, False])
                )
                db.add(feedback)
            
            logger.info(f"   ✅ Added: {media} - {prompt[:30]}...")
        
        db.commit()
        
        # ===== SUMMARY =====
        logger.info("\n" + "=" * 60)
        logger.info("✅ SAMPLE DATA ADDED SUCCESSFULLY!")
        logger.info("=" * 60)
        logger.info("\n📊 SUMMARY:")
        logger.info(f"   👤 Users: {db.query(User).count()}")
        logger.info(f"   📋 Plans: {db.query(SubscriptionPlan).count()}")
        logger.info(f"   🎨 Generations: {db.query(GenerationHistory).count()}")
        logger.info("=" * 60)
        logger.info("\n🔑 TEST USER:")
        logger.info("   Username: testuser")
        logger.info("   Password: password123")
        logger.info("=" * 60)
        
    except Exception as e:
        logger.error(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()