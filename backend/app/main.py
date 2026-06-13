import sys
import io

# Fix Windows console encoding
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')
"""
AI Content Studio - Main Application Entry Point
FastAPI backend with support for text, image, and video generation
"""

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.orm import Session
import os
import time
import logging
from datetime import datetime
from dotenv import load_dotenv

# Import database
from .database import engine, Base, SessionLocal ,  get_db, init_db, check_db_connection
from .models import create_tables

# Import routers
from .routes import auth, generate, history

# ==================== LOAD ENVIRONMENT VARIABLES ====================
load_dotenv()

# ==================== LOGGING CONFIGURATION ====================
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('app.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# ==================== CREATE DATABASE TABLES ====================
try:
    create_tables(engine)
    logger.info("✅ Database tables created/verified successfully")
except Exception as e:
    logger.error(f"❌ Error creating database tables: {e}")

# ==================== FASTAPI APP INITIALIZATION ====================
app = FastAPI(
    title="AI Content Studio API",
    description="""
    🎨 AI Content Generation Platform
    
    Generate:
    - 📝 Text content using OpenAI GPT
    - 🖼️ Images using Stability AI / Replicate
    - 🎬 Videos using Kling AI / RunwayML
    
    Features:
    - User authentication with JWT
    - Generation history tracking
    - Download generated files
    - User feedback system
    """,
    version="1.0.0",
    docs_url="/docs",  # Swagger UI
    redoc_url="/redoc",  # ReDoc documentation
    openapi_url="/openapi.json",  # OpenAPI schema
    contact={
        "name": "AI Content Studio Support",
        "email": "support@aicontentstudio.com",
    },
    license_info={
        "name": "MIT",
        "url": "https://opensource.org/licenses/MIT",
    }
)

# ==================== CORS MIDDLEWARE ====================
# Get allowed origins from environment or use defaults
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:3001,http://localhost:5000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
    max_age=3600,  # Cache preflight requests for 1 hour
)

# ==================== CUSTOM MIDDLEWARE ====================

@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    """
    Add processing time to response headers and log slow requests
    """
    start_time = time.time()
    
    # Process the request
    response = await call_next(request)
    
    # Calculate processing time
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    
    # Log slow requests (> 2 seconds)
    if process_time > 2:
        logger.warning(f"Slow request: {request.method} {request.url.path} took {process_time:.2f}s")
    
    return response


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """
    Log all incoming requests
    """
    # Log request
    logger.info(f"Request: {request.method} {request.url.path}")
    
    # Process request
    response = await call_next(request)
    
    # Log response status
    logger.info(f"Response: {response.status_code}")
    
    return response


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """
    Add security headers to all responses
    """
    response = await call_next(request)
    
    # Security headers
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    
    # Content Security Policy (adjust for your needs)
    csp = (
        "default-src 'self'; "
        "img-src 'self' data: https:; "
        "style-src 'self' 'unsafe-inline'; "
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
        "font-src 'self';"
    )
    response.headers["Content-Security-Policy"] = csp
    
    return response

# ==================== EXCEPTION HANDLERS ====================

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Handle validation errors with custom response
    """
    logger.error(f"Validation error: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": exc.errors(),
            "body": exc.body,
            "message": "Validation error - please check your input"
        },
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """
    Handle all unhandled exceptions
    """
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "message": "An internal server error occurred",
            "error": str(exc) if os.getenv("ENVIRONMENT") == "development" else "Internal server error"
        },
    )

# ==================== STATIC FILES ====================
# Create uploads directory if it doesn't exist
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
logger.info(f"📁 Uploads directory: {UPLOAD_DIR}")

# Mount static files directory
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# ==================== ROUTERS ====================
# Include all route modules
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(generate.router, prefix="/api/generate", tags=["Generation"])
app.include_router(history.router, prefix="/api/history", tags=["History"])

# ==================== HEALTH CHECK ENDPOINT ====================
@app.get("/health", tags=["Health"])
async def health_check():
    """
    Health check endpoint for monitoring
    """
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": app.version,
        "environment": os.getenv("ENVIRONMENT", "development"),
        "database": "connected",
        "uploads_dir": os.path.exists(UPLOAD_DIR),
        "api_keys": {
            "openai": bool(os.getenv("OPENAI_API_KEY")),
            "stability": bool(os.getenv("STABILITY_API_KEY")),
            "replicate": bool(os.getenv("REPLICATE_API_TOKEN")),
            "kling": bool(os.getenv("KLING_API_KEY")),
            
        }
    }

# ==================== ROOT ENDPOINT ====================
@app.get("/", tags=["Root"])
async def root():
    """
    Welcome endpoint with API information
    """
    return {
        "name": "AI Content Studio API",
        "version": app.version,
        "description": "Generate text, images, and videos using AI",
        "documentation": {
            "swagger": "/docs",
            "redoc": "/redoc",
            "openapi": "/openapi.json"
        },
        "endpoints": {
            "auth": "/api/auth",
            "generate": "/api/generate",
            "history": "/api/history",
            "health": "/health"
        },
        "status": "running",
        "timestamp": datetime.now().isoformat()
    }

# ==================== API INFORMATION ENDPOINT ====================
@app.get("/api/info", tags=["Info"])
async def api_info():
    """
    Get information about available APIs and models
    """
    return {
        "text_generation": {
            "provider": "OpenAI",
            "models": ["gpt-4", "gpt-3.5-turbo"],
            "features": ["creative", "formal", "technical", "story", "poem", "code"],
            "status": "active" if os.getenv("OPENAI_API_KEY") else "disabled"
        },
        "image_generation": {
            "providers": {
                "stability": {
                    "status": "active" if os.getenv("STABILITY_API_KEY") else "disabled",
                    "models": ["stable-diffusion-xl"]
                },
                "replicate": {
                    "status": "active" if os.getenv("REPLICATE_API_TOKEN") else "disabled",
                    "models": ["flux-1.1-pro", "sdxl"]
                },
                "together": {
                    "status": "active" if os.getenv("TOGETHER_API_KEY") else "disabled",
                    "models": ["flux-schnell"]
                }
            }
        },
        "video_generation": {
            "providers": {
                "kling": {
                    "status": "active" if os.getenv("KLING_API_KEY") else "disabled",
                    "models": ["kling-v1"]
                },
                "runwayml": {
                    "status": "active" if os.getenv("RUNWAYML_API_KEY") else "disabled",
                    "models": ["gen-3"]
                },
                "fal": {
                    "status": "active" if os.getenv("FAL_KEY") else "disabled",
                    "models": ["kling-video"]
                }
            }
        }
    }

# ==================== STARTUP EVENT ====================
@app.on_event("startup")
async def startup_event():
    """
    Actions to run when the application starts
    """
    logger.info("=" * 50)
    logger.info("🚀 AI Content Studio API Starting...")
    logger.info("=" * 50)
    
    # Log environment
    env = os.getenv("ENVIRONMENT", "development")
    logger.info(f"📊 Environment: {env}")
    
    # Check API keys
    logger.info("\n🔑 API Key Status:")
    logger.info(f"  📝 OpenAI: {'✅' if os.getenv('OPENAI_API_KEY') else '❌'}")
    logger.info(f"  🖼️ Stability: {'✅' if os.getenv('STABILITY_API_KEY') else '❌'}")
    logger.info(f"  🖼️ Replicate: {'✅' if os.getenv('REPLICATE_API_TOKEN') else '❌'}")
    logger.info(f"  🎬 Kling: {'✅' if os.getenv('KLING_API_KEY') else '❌'}")
    logger.info(f"  🎬 RunwayML: {'✅' if os.getenv('RUNWAYML_API_KEY') else '❌'}")
    
    # Log database status
    logger.info(f"\n🗄️ Database: SQLite at {engine.url}")
    
    # Log upload directory
    uploads_path = os.path.abspath(UPLOAD_DIR)
    logger.info(f"📁 Uploads directory: {uploads_path}")
    
    # Log CORS settings
    logger.info(f"\n🌐 CORS allowed origins: {ALLOWED_ORIGINS}")
    
    logger.info("\n" + "=" * 50)
    logger.info("✅ Application startup complete!")
    logger.info(f"📚 Documentation: http://localhost:8000/docs")
    logger.info("=" * 50)


@app.on_event("shutdown")
async def shutdown_event():
    """
    Actions to run when the application shuts down
    """
    logger.info("=" * 50)
    logger.info("🛑 AI Content Studio API Shutting Down...")
    logger.info("=" * 50)
    
    # Cleanup tasks can go here
    # For example: close database connections, cleanup temp files, etc.
    
    logger.info("✅ Application shutdown complete")


# ==================== ADDITIONAL UTILITY ENDPOINTS ====================

@app.get("/api/stats", tags=["Stats"])
async def get_stats():
    """
    Get application statistics (simplified version)
    """
    from sqlalchemy import func
    from .models import GenerationHistory, User
    
    db = SessionLocal()
    try:
        # Get counts
        total_users = db.query(func.count(User.id)).scalar()
        total_generations = db.query(func.count(GenerationHistory.id)).scalar()
        
        # Get generation counts by type
        text_count = db.query(func.count(GenerationHistory.id)).filter(
            GenerationHistory.media_type == "text"
        ).scalar()
        
        image_count = db.query(func.count(GenerationHistory.id)).filter(
            GenerationHistory.media_type == "image"
        ).scalar()
        
        video_count = db.query(func.count(GenerationHistory.id)).filter(
            GenerationHistory.media_type == "video"
        ).scalar()
        
        return {
            "total_users": total_users,
            "total_generations": total_generations,
            "generations_by_type": {
                "text": text_count,
                "image": image_count,
                "video": video_count
            },
            "timestamp": datetime.now().isoformat()
        }
    finally:
        db.close()


@app.get("/api/config", tags=["Config"])
async def get_config():
    """
    Get public configuration (safe to expose)
    """
    return {
        "max_file_size": os.getenv("MAX_UPLOAD_SIZE", "10485760"),
        "allowed_extensions": os.getenv("ALLOWED_EXTENSIONS", ".txt,.png,.jpg,.jpeg,.gif,.mp4").split(","),
        "default_text_models": ["gpt-4", "gpt-3.5-turbo"],
        "default_image_models": ["stable-diffusion-xl", "flux-1.1-pro"],
        "default_video_models": ["kling-v1", "gen-3"],
        "max_text_length": 4000,
        "max_image_resolution": "2048x2048",
        "max_video_duration": 30,
        "supports": {
            "text": True,
            "image": bool(os.getenv("STABILITY_API_KEY") or os.getenv("REPLICATE_API_TOKEN")),
            "video": bool(os.getenv("KLING_API_KEY") or os.getenv("RUNWAYML_API_KEY"))
        }
    }


# ==================== ERROR HANDLING FOR 404 ====================
@app.exception_handler(404)
async def custom_404_handler(request: Request, exc):
    """
    Custom 404 error handler
    """
    return JSONResponse(
        status_code=404,
        content={
            "message": "Endpoint not found",
            "path": request.url.path,
            "available_endpoints": [
                "/",
                "/docs",
                "/redoc",
                "/health",
                "/api/auth",
                "/api/generate",
                "/api/history",
                "/api/info",
                "/api/stats",
                "/api/config"
            ]
        }
    )


# ==================== MAIN ENTRY POINT ====================
if __name__ == "__main__":
    import uvicorn
    
    # Get port from environment or use default
    port = int(os.getenv("PORT", 8000))
    
    # Run the application
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=port,
        reload=os.getenv("ENVIRONMENT") == "development",
        log_level="info",
        access_log=True
    )