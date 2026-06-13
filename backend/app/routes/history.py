"""
History Management Routes
=========================
Endpoints for viewing, managing, and analyzing generation history.
Includes filtering, pagination, export, and analytics.
"""

from fastapi import APIRouter, Depends, HTTPException, Query, Request, BackgroundTasks
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc, asc, func, and_, or_
from typing import Optional, List
from datetime import datetime, timedelta
import csv
import io
import json
import os
import uuid
from pydantic import BaseModel

from ..database import get_db
from ..models import GenerationHistory, GenerationFeedback, User
from ..routes.auth import get_current_active_user
import logging

# Setup logging
logger = logging.getLogger(__name__)

router = APIRouter()

# ==================== PYDANTIC MODELS ====================

class HistoryItemResponse(BaseModel):
    """Response model for a single history item"""
    id: int
    user_id: int
    prompt: str
    media_type: str
    style: Optional[str] = None
    result_url: Optional[str] = None
    result_text: Optional[str] = None
    result_thumbnail: Optional[str] = None
    parameters: Optional[dict] = None
    model_used: Optional[str] = None
    generation_time: Optional[float] = None
    tokens_used: Optional[int] = None
    cost: Optional[float] = None
    status: str
    error_message: Optional[str] = None
    created_at: datetime
    
    class Config:
        orm_mode = True


class HistoryListResponse(BaseModel):
    """Response model for paginated history list"""
    total: int
    page: int
    page_size: int
    total_pages: int
    items: List[HistoryItemResponse]


class FeedbackCreate(BaseModel):
    """Model for creating feedback"""
    rating: Optional[int] = None
    quality_rating: Optional[int] = None
    relevance_rating: Optional[int] = None
    speed_rating: Optional[int] = None
    comments: Optional[str] = None
    is_favorite: bool = False
    would_use_again: bool = True


class FeedbackResponse(BaseModel):
    """Response model for feedback"""
    id: int
    generation_id: int
    rating: Optional[int] = None
    quality_rating: Optional[int] = None
    relevance_rating: Optional[int] = None
    speed_rating: Optional[int] = None
    comments: Optional[str] = None
    is_favorite: bool
    would_use_again: bool
    created_at: datetime
    
    class Config:
        orm_mode = True


class HistoryStatsResponse(BaseModel):
    """Response model for history statistics"""
    total_generations: int
    total_text: int
    total_images: int
    total_videos: int
    total_tokens_used: int
    total_cost: float
    average_generation_time: float
    favorite_count: int
    most_used_model: Optional[str] = None
    most_common_prompt_length: float
    generations_by_day: List[dict]
    media_type_breakdown: List[dict]
    model_breakdown: List[dict]


class ExportResponse(BaseModel):
    """Response model for export"""
    export_url: str
    filename: str
    format: str
    size: int
    created_at: datetime


class BatchDeleteRequest(BaseModel):
    """Request model for batch delete"""
    ids: List[int]
    confirm: bool = False


class HistorySearchParams(BaseModel):
    """Search parameters for history"""
    query: Optional[str] = None
    media_type: Optional[str] = None
    style: Optional[str] = None
    model: Optional[str] = None
    status: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    min_rating: Optional[int] = None
    is_favorite: Optional[bool] = None
    sort_by: str = "created_at"
    sort_order: str = "desc"


# ==================== HELPER FUNCTIONS ====================

def apply_filters(query, search_params: HistorySearchParams, user_id: int):
    """Apply filters to history query"""
    
    # Base filter by user
    query = query.filter(GenerationHistory.user_id == user_id)
    
    # Text search in prompt
    if search_params.query:
        query = query.filter(
            GenerationHistory.prompt.ilike(f"%{search_params.query}%")
        )
    
    # Media type filter
    if search_params.media_type:
        query = query.filter(GenerationHistory.media_type == search_params.media_type)
    
    # Style filter
    if search_params.style:
        query = query.filter(GenerationHistory.style == search_params.style)
    
    # Model filter
    if search_params.model:
        query = query.filter(GenerationHistory.model_used == search_params.model)
    
    # Status filter
    if search_params.status:
        query = query.filter(GenerationHistory.status == search_params.status)
    
    # Date range filter
    if search_params.start_date:
        query = query.filter(GenerationHistory.created_at >= search_params.start_date)
    if search_params.end_date:
        query = query.filter(GenerationHistory.created_at <= search_params.end_date)
    
    # Rating filter (join with feedback)
    if search_params.min_rating:
        query = query.join(GenerationFeedback).filter(
            GenerationFeedback.rating >= search_params.min_rating
        )
    
    # Favorite filter
    if search_params.is_favorite is not None:
        query = query.join(GenerationFeedback).filter(
            GenerationFeedback.is_favorite == search_params.is_favorite
        )
    
    return query


def apply_sorting(query, sort_by: str, sort_order: str):
    """Apply sorting to query"""
    
    sort_column = getattr(GenerationHistory, sort_by, GenerationHistory.created_at)
    
    if sort_order.lower() == "asc":
        query = query.order_by(asc(sort_column))
    else:
        query = query.order_by(desc(sort_column))
    
    return query


async def generate_export_file(user_id: int, format: str, db: Session):
    """Generate export file for user history"""
    
    # Get user's history
    history = db.query(GenerationHistory).filter(
        GenerationHistory.user_id == user_id
    ).order_by(desc(GenerationHistory.created_at)).all()
    
    # Create exports directory
    os.makedirs("exports", exist_ok=True)
    
    filename = f"exports/history_{user_id}_{uuid.uuid4()}.{format}"
    
    if format == "csv":
        # Generate CSV
        with open(filename, 'w', newline='', encoding='utf-8') as csvfile:
            writer = csv.writer(csvfile)
            
            # Write header
            writer.writerow([
                'ID', 'Prompt', 'Media Type', 'Style', 'Model Used',
                'Status', 'Created At', 'Generation Time (s)',
                'Tokens Used', 'Cost ($)', 'Result URL'
            ])
            
            # Write data
            for item in history:
                writer.writerow([
                    item.id,
                    item.prompt,
                    item.media_type,
                    item.style,
                    item.model_used,
                    item.status,
                    item.created_at.isoformat(),
                    item.generation_time,
                    item.tokens_used,
                    item.cost,
                    item.result_url
                ])
        
        file_size = os.path.getsize(filename)
        
    elif format == "json":
        # Generate JSON
        data = []
        for item in history:
            data.append({
                'id': item.id,
                'prompt': item.prompt,
                'media_type': item.media_type,
                'style': item.style,
                'model_used': item.model_used,
                'status': item.status,
                'created_at': item.created_at.isoformat(),
                'generation_time': item.generation_time,
                'tokens_used': item.tokens_used,
                'cost': item.cost,
                'result_url': item.result_url,
                'parameters': item.parameters
            })
        
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2)
        
        file_size = os.path.getsize(filename)
        
    else:
        raise ValueError(f"Unsupported format: {format}")
    
    return filename, file_size


# ==================== HISTORY ENDPOINTS ====================

@router.get("/", response_model=HistoryListResponse)
async def get_history(
    request: Request,
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    media_type: Optional[str] = Query(None, description="Filter by media type"),
    search: Optional[str] = Query(None, description="Search in prompts"),
    sort_by: str = Query("created_at", description="Sort field"),
    sort_order: str = Query("desc", description="Sort order (asc/desc)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get paginated generation history for current user
    """
    try:
        # Build query
        query = db.query(GenerationHistory).filter(
            GenerationHistory.user_id == current_user.id
        )
        
        # Apply filters
        if media_type:
            query = query.filter(GenerationHistory.media_type == media_type)
        
        if search:
            query = query.filter(GenerationHistory.prompt.ilike(f"%{search}%"))
        
        # Get total count before pagination
        total = query.count()
        
        # Apply sorting
        if sort_by == "created_at":
            if sort_order == "asc":
                query = query.order_by(asc(GenerationHistory.created_at))
            else:
                query = query.order_by(desc(GenerationHistory.created_at))
        elif sort_by == "prompt":
            if sort_order == "asc":
                query = query.order_by(asc(GenerationHistory.prompt))
            else:
                query = query.order_by(desc(GenerationHistory.prompt))
        elif sort_by == "media_type":
            if sort_order == "asc":
                query = query.order_by(asc(GenerationHistory.media_type))
            else:
                query = query.order_by(desc(GenerationHistory.media_type))
        
        # Apply pagination
        items = query.offset((page - 1) * page_size).limit(page_size).all()
        
        # Calculate total pages
        total_pages = (total + page_size - 1) // page_size
        
        logger.info(f"User {current_user.id} fetched history: page {page}, {len(items)} items")
        
        return {
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "items": items
        }
        
    except Exception as e:
        logger.error(f"Error fetching history: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch history")


@router.get("/recent", response_model=List[HistoryItemResponse])
async def get_recent_history(
    limit: int = Query(10, ge=1, le=50, description="Number of recent items"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get recent generation history
    """
    try:
        items = db.query(GenerationHistory).filter(
            GenerationHistory.user_id == current_user.id
        ).order_by(
            desc(GenerationHistory.created_at)
        ).limit(limit).all()
        
        return items
        
    except Exception as e:
        logger.error(f"Error fetching recent history: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch recent history")


@router.get("/{generation_id}", response_model=HistoryItemResponse)
async def get_history_item(
    generation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get a specific history item by ID
    """
    try:
        item = db.query(GenerationHistory).filter(
            GenerationHistory.id == generation_id,
            GenerationHistory.user_id == current_user.id
        ).first()
        
        if not item:
            raise HTTPException(status_code=404, detail="Generation not found")
        
        return item
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching history item {generation_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch history item")


@router.delete("/{generation_id}")
async def delete_history_item(
    generation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Delete a specific history item
    """
    try:
        item = db.query(GenerationHistory).filter(
            GenerationHistory.id == generation_id,
            GenerationHistory.user_id == current_user.id
        ).first()
        
        if not item:
            raise HTTPException(status_code=404, detail="Generation not found")
        
        # Delete the file if it exists
        if item.result_url:
            file_path = item.result_url.lstrip('/')
            if os.path.exists(file_path):
                os.remove(file_path)
                logger.info(f"Deleted file: {file_path}")
        
        db.delete(item)
        db.commit()
        
        logger.info(f"User {current_user.id} deleted generation {generation_id}")
        
        return {"message": "Generation deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting history item {generation_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete history item")


@router.post("/batch-delete")
async def batch_delete(
    request: BatchDeleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Delete multiple history items at once
    """
    if not request.confirm:
        raise HTTPException(status_code=400, detail="Please confirm batch deletion")
    
    try:
        # Get items to delete
        items = db.query(GenerationHistory).filter(
            GenerationHistory.id.in_(request.ids),
            GenerationHistory.user_id == current_user.id
        ).all()
        
        if not items:
            raise HTTPException(status_code=404, detail="No items found")
        
        # Delete files
        for item in items:
            if item.result_url:
                file_path = item.result_url.lstrip('/')
                if os.path.exists(file_path):
                    os.remove(file_path)
        
        # Delete from database
        deleted_count = db.query(GenerationHistory).filter(
            GenerationHistory.id.in_(request.ids),
            GenerationHistory.user_id == current_user.id
        ).delete(synchronize_session=False)
        
        db.commit()
        
        logger.info(f"User {current_user.id} deleted {deleted_count} generations")
        
        return {
            "message": f"Successfully deleted {deleted_count} generations",
            "deleted_count": deleted_count
        }
        
    except Exception as e:
        logger.error(f"Error in batch delete: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete items")


@router.delete("/clear/all")
async def clear_all_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Clear ALL history for current user (use with caution)
    """
    try:
        # Get all items
        items = db.query(GenerationHistory).filter(
            GenerationHistory.user_id == current_user.id
        ).all()
        
        # Delete files
        for item in items:
            if item.result_url:
                file_path = item.result_url.lstrip('/')
                if os.path.exists(file_path):
                    os.remove(file_path)
        
        # Delete from database
        deleted_count = db.query(GenerationHistory).filter(
            GenerationHistory.user_id == current_user.id
        ).delete(synchronize_session=False)
        
        db.commit()
        
        logger.info(f"User {current_user.id} cleared all history ({deleted_count} items)")
        
        return {
            "message": f"Successfully cleared {deleted_count} generations",
            "deleted_count": deleted_count
        }
        
    except Exception as e:
        logger.error(f"Error clearing history: {e}")
        raise HTTPException(status_code=500, detail="Failed to clear history")


# ==================== FEEDBACK ENDPOINTS ====================

@router.post("/{generation_id}/feedback", response_model=FeedbackResponse)
async def add_feedback(
    generation_id: int,
    feedback: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Add or update feedback for a generation
    """
    try:
        # Check if generation exists and belongs to user
        generation = db.query(GenerationHistory).filter(
            GenerationHistory.id == generation_id,
            GenerationHistory.user_id == current_user.id
        ).first()
        
        if not generation:
            raise HTTPException(status_code=404, detail="Generation not found")
        
        # Check if feedback already exists
        existing_feedback = db.query(GenerationFeedback).filter(
            GenerationFeedback.generation_id == generation_id
        ).first()
        
        if existing_feedback:
            # Update existing feedback
            for key, value in feedback.dict(exclude_unset=True).items():
                setattr(existing_feedback, key, value)
            db.commit()
            db.refresh(existing_feedback)
            result = existing_feedback
            logger.info(f"Updated feedback for generation {generation_id}")
        else:
            # Create new feedback
            new_feedback = GenerationFeedback(
                generation_id=generation_id,
                **feedback.dict()
            )
            db.add(new_feedback)
            db.commit()
            db.refresh(new_feedback)
            result = new_feedback
            logger.info(f"Added feedback for generation {generation_id}")
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adding feedback: {e}")
        raise HTTPException(status_code=500, detail="Failed to add feedback")


@router.get("/{generation_id}/feedback", response_model=FeedbackResponse)
async def get_feedback(
    generation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get feedback for a generation
    """
    try:
        # Check if generation exists and belongs to user
        generation = db.query(GenerationHistory).filter(
            GenerationHistory.id == generation_id,
            GenerationHistory.user_id == current_user.id
        ).first()
        
        if not generation:
            raise HTTPException(status_code=404, detail="Generation not found")
        
        feedback = db.query(GenerationFeedback).filter(
            GenerationFeedback.generation_id == generation_id
        ).first()
        
        if not feedback:
            raise HTTPException(status_code=404, detail="Feedback not found")
        
        return feedback
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching feedback: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch feedback")


@router.delete("/{generation_id}/feedback")
async def delete_feedback(
    generation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Delete feedback for a generation
    """
    try:
        feedback = db.query(GenerationFeedback).filter(
            GenerationFeedback.generation_id == generation_id
        ).first()
        
        if not feedback:
            raise HTTPException(status_code=404, detail="Feedback not found")
        
        db.delete(feedback)
        db.commit()
        
        logger.info(f"Deleted feedback for generation {generation_id}")
        
        return {"message": "Feedback deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting feedback: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete feedback")


@router.post("/{generation_id}/favorite")
async def toggle_favorite(
    generation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Toggle favorite status for a generation
    """
    try:
        # Check if generation exists and belongs to user
        generation = db.query(GenerationHistory).filter(
            GenerationHistory.id == generation_id,
            GenerationHistory.user_id == current_user.id
        ).first()
        
        if not generation:
            raise HTTPException(status_code=404, detail="Generation not found")
        
        # Get or create feedback
        feedback = db.query(GenerationFeedback).filter(
            GenerationFeedback.generation_id == generation_id
        ).first()
        
        if not feedback:
            feedback = GenerationFeedback(
                generation_id=generation_id,
                is_favorite=True
            )
            db.add(feedback)
        else:
            feedback.is_favorite = not feedback.is_favorite
        
        db.commit()
        
        return {
            "generation_id": generation_id,
            "is_favorite": feedback.is_favorite
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error toggling favorite: {e}")
        raise HTTPException(status_code=500, detail="Failed to toggle favorite")


@router.get("/favorites/all", response_model=List[HistoryItemResponse])
async def get_favorites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get all favorite generations
    """
    try:
        items = db.query(GenerationHistory).join(
            GenerationFeedback
        ).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationFeedback.is_favorite == True
        ).order_by(
            desc(GenerationHistory.created_at)
        ).all()
        
        return items
        
    except Exception as e:
        logger.error(f"Error fetching favorites: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch favorites")


# ==================== STATISTICS ENDPOINTS ====================

@router.get("/stats/summary", response_model=HistoryStatsResponse)
async def get_history_stats(
    days: int = Query(30, ge=1, le=365, description="Number of days to analyze"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get detailed statistics about user's generation history
    """
    try:
        # Calculate date range
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        # Base query for the period
        base_query = db.query(GenerationHistory).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at >= start_date,
            GenerationHistory.created_at <= end_date
        )
        
        # Total counts
        total_generations = base_query.count()
        
        # Count by media type
        text_count = base_query.filter(GenerationHistory.media_type == "text").count()
        image_count = base_query.filter(GenerationHistory.media_type == "image").count()
        video_count = base_query.filter(GenerationHistory.media_type == "video").count()
        
        # Tokens and cost
        tokens_used = db.query(func.sum(GenerationHistory.tokens_used)).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at >= start_date
        ).scalar() or 0
        
        total_cost = db.query(func.sum(GenerationHistory.cost)).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at >= start_date
        ).scalar() or 0.0
        
        # Average generation time
        avg_time = db.query(func.avg(GenerationHistory.generation_time)).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at >= start_date
        ).scalar() or 0.0
        
        # Favorite count
        favorite_count = db.query(GenerationFeedback).join(
            GenerationHistory
        ).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationFeedback.is_favorite == True,
            GenerationHistory.created_at >= start_date
        ).count()
        
        # Most used model
        most_used_model = db.query(
            GenerationHistory.model_used,
            func.count().label('count')
        ).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at >= start_date,
            GenerationHistory.model_used.isnot(None)
        ).group_by(
            GenerationHistory.model_used
        ).order_by(
            desc('count')
        ).first()
        
        # Average prompt length
        avg_prompt_length = db.query(
            func.avg(func.length(GenerationHistory.prompt))
        ).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at >= start_date
        ).scalar() or 0.0
        
        # Generations by day
        daily_stats = []
        for i in range(days):
            day = start_date + timedelta(days=i)
            next_day = day + timedelta(days=1)
            
            day_count = db.query(GenerationHistory).filter(
                GenerationHistory.user_id == current_user.id,
                GenerationHistory.created_at >= day,
                GenerationHistory.created_at < next_day
            ).count()
            
            daily_stats.append({
                "date": day.date().isoformat(),
                "count": day_count
            })
        
        # Media type breakdown
        media_breakdown = [
            {"media_type": "text", "count": text_count},
            {"media_type": "image", "count": image_count},
            {"media_type": "video", "count": video_count}
        ]
        
        # Model breakdown
        model_stats = db.query(
            GenerationHistory.model_used,
            func.count().label('count')
        ).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at >= start_date,
            GenerationHistory.model_used.isnot(None)
        ).group_by(
            GenerationHistory.model_used
        ).order_by(
            desc('count')
        ).limit(5).all()
        
        model_breakdown = [
            {"model": stat[0], "count": stat[1]} for stat in model_stats
        ]
        
        return {
            "total_generations": total_generations,
            "total_text": text_count,
            "total_images": image_count,
            "total_videos": video_count,
            "total_tokens_used": tokens_used,
            "total_cost": float(total_cost),
            "average_generation_time": float(avg_time),
            "favorite_count": favorite_count,
            "most_used_model": most_used_model[0] if most_used_model else None,
            "most_common_prompt_length": float(avg_prompt_length),
            "generations_by_day": daily_stats,
            "media_type_breakdown": media_breakdown,
            "model_breakdown": model_breakdown
        }
        
    except Exception as e:
        logger.error(f"Error generating stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate statistics")


@router.get("/stats/daily")
async def get_daily_stats(
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get daily generation counts
    """
    try:
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        stats = []
        for i in range(days):
            day = start_date + timedelta(days=i)
            next_day = day + timedelta(days=1)
            
            # Get counts for this day
            counts = db.query(
                GenerationHistory.media_type,
                func.count().label('count')
            ).filter(
                GenerationHistory.user_id == current_user.id,
                GenerationHistory.created_at >= day,
                GenerationHistory.created_at < next_day
            ).group_by(
                GenerationHistory.media_type
            ).all()
            
            day_stats = {
                "date": day.date().isoformat(),
                "total": sum(c[1] for c in counts),
                "text": 0,
                "image": 0,
                "video": 0
            }
            
            for media_type, count in counts:
                day_stats[media_type] = count
            
            stats.append(day_stats)
        
        return stats
        
    except Exception as e:
        logger.error(f"Error fetching daily stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch daily stats")


# ==================== EXPORT ENDPOINTS ====================

@router.post("/export")
async def export_history(
    background_tasks: BackgroundTasks,
    format: str = Query("csv", regex="^(csv|json)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Export all history to CSV or JSON file
    """
    try:
        # Generate export file
        filename, file_size = await generate_export_file(
            current_user.id, format, db
        )
        
        # Schedule cleanup after 1 hour
        async def cleanup():
            await asyncio.sleep(3600)
            if os.path.exists(filename):
                os.remove(filename)
        
        background_tasks.add_task(cleanup)
        
        logger.info(f"User {current_user.id} exported history to {format}")
        
        return {
            "export_url": f"/api/history/download-export/{os.path.basename(filename)}",
            "filename": os.path.basename(filename),
            "format": format,
            "size": file_size,
            "created_at": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error exporting history: {e}")
        raise HTTPException(status_code=500, detail="Failed to export history")


@router.get("/download-export/{filename}")
async def download_export(
    filename: str,
    current_user: User = Depends(get_current_active_user)
):
    """
    Download exported history file
    """
    file_path = f"exports/{filename}"
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Export file not found")
    
    # Security check - ensure filename contains user ID
    if str(current_user.id) not in filename:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return FileResponse(
        file_path,
        media_type='application/octet-stream',
        filename=filename
    )


# ==================== SEARCH ENDPOINT ====================

@router.post("/search", response_model=HistoryListResponse)
async def search_history(
    search_params: HistorySearchParams,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Advanced search through generation history
    """
    try:
        # Build query with filters
        query = db.query(GenerationHistory)
        query = apply_filters(query, search_params, current_user.id)
        
        # Get total count
        total = query.count()
        
        # Apply sorting
        query = apply_sorting(query, search_params.sort_by, search_params.sort_order)
        
        # Apply pagination
        items = query.offset((page - 1) * page_size).limit(page_size).all()
        
        # Calculate total pages
        total_pages = (total + page_size - 1) // page_size
        
        logger.info(f"User {current_user.id} searched history: {len(items)} results")
        
        return {
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "items": items
        }
        
    except Exception as e:
        logger.error(f"Error searching history: {e}")
        raise HTTPException(status_code=500, detail="Failed to search history")


# ==================== ANALYTICS ENDPOINTS ====================

@router.get("/analytics/models")
async def get_model_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get performance metrics by model
    """
    try:
        results = db.query(
            GenerationHistory.model_used,
            func.count().label('usage_count'),
            func.avg(GenerationHistory.generation_time).label('avg_time'),
            func.avg(GenerationHistory.tokens_used).label('avg_tokens'),
            func.avg(GenerationHistory.cost).label('avg_cost')
        ).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.model_used.isnot(None)
        ).group_by(
            GenerationHistory.model_used
        ).all()
        
        return [
            {
                "model": r[0],
                "usage_count": r[1],
                "avg_generation_time": float(r[2]) if r[2] else None,
                "avg_tokens_used": int(r[3]) if r[3] else None,
                "avg_cost": float(r[4]) if r[4] else None
            }
            for r in results
        ]
        
    except Exception as e:
        logger.error(f"Error fetching model analytics: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch model analytics")


@router.get("/analytics/prompts")
async def get_popular_prompts(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get most frequently used prompts
    """
    try:
        results = db.query(
            GenerationHistory.prompt,
            func.count().label('usage_count')
        ).filter(
            GenerationHistory.user_id == current_user.id
        ).group_by(
            GenerationHistory.prompt
        ).order_by(
            desc('usage_count')
        ).limit(limit).all()
        
        return [
            {
                "prompt": r[0][:100] + "..." if len(r[0]) > 100 else r[0],
                "full_prompt": r[0],
                "usage_count": r[1]
            }
            for r in results
        ]
        
    except Exception as e:
        logger.error(f"Error fetching popular prompts: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch popular prompts")


# ==================== MAINTENANCE ENDPOINTS ====================

@router.post("/cleanup")
async def cleanup_old_generations(
    days: int = Query(30, ge=1, description="Delete generations older than X days"),
    confirm: bool = Query(False, description="Confirm deletion"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Clean up old generations (older than specified days)
    """
    if not confirm:
        raise HTTPException(
            status_code=400,
            detail="Please confirm cleanup with ?confirm=true"
        )
    
    try:
        cutoff_date = datetime.now() - timedelta(days=days)
        
        # Get items to delete
        items = db.query(GenerationHistory).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at < cutoff_date
        ).all()
        
        # Delete files
        for item in items:
            if item.result_url:
                file_path = item.result_url.lstrip('/')
                if os.path.exists(file_path):
                    os.remove(file_path)
        
        # Delete from database
        deleted_count = db.query(GenerationHistory).filter(
            GenerationHistory.user_id == current_user.id,
            GenerationHistory.created_at < cutoff_date
        ).delete(synchronize_session=False)
        
        db.commit()
        
        logger.info(f"User {current_user.id} cleaned up {deleted_count} old generations")
        
        return {
            "message": f"Cleaned up {deleted_count} generations older than {days} days",
            "deleted_count": deleted_count
        }
        
    except Exception as e:
        logger.error(f"Error cleaning up history: {e}")
        raise HTTPException(status_code=500, detail="Failed to cleanup history")