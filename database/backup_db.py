# database/backup_db.py

"""
Run this to backup your database
"""

import shutil
import os
from datetime import datetime
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def backup_database():
    """Create database backup"""
    try:
        logger.info("=" * 60)
        logger.info("💾 BACKING UP DATABASE")
        logger.info("=" * 60)
        
        # Check if database exists
        db_file = "studio.db"
        if not os.path.exists(db_file):
            logger.error(f"❌ Database not found: {db_file}")
            return False
        
        # Create backups folder
        backup_dir = "backups"
        os.makedirs(backup_dir, exist_ok=True)
        
        # Create backup filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_file = f"{backup_dir}/studio_backup_{timestamp}.db"
        
        # Copy database
        shutil.copy2(db_file, backup_file)
        
        # Verify
        if os.path.exists(backup_file):
            orig_size = os.path.getsize(db_file)
            backup_size = os.path.getsize(backup_file)
            
            logger.info(f"✅ Backup created: {backup_file}")
            logger.info(f"   Original: {orig_size:,} bytes")
            logger.info(f"   Backup: {backup_size:,} bytes")
            
            # List recent backups
            backups = sorted(os.listdir(backup_dir))[-5:]
            if backups:
                logger.info("\n📋 Recent backups:")
                for b in backups:
                    b_path = os.path.join(backup_dir, b)
                    b_size = os.path.getsize(b_path)
                    logger.info(f"   • {b} ({b_size:,} bytes)")
            
            logger.info("=" * 60)
            return True
        
    except Exception as e:
        logger.error(f"❌ Backup failed: {e}")
        return False

if __name__ == "__main__":
    backup_database()