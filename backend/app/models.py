from sqlalchemy import Column, Integer, String, DateTime, Text, JSON, Boolean, Float, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    """
    User model for authentication and profile management
    """
    __tablename__ = "users"
    
    # Primary Key
    id = Column(Integer, primary_key=True, index=True)
    
    # User Information
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    
    # Account Status
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    is_admin = Column(Boolean, default=False)
    
    # Usage Statistics
    total_generations = Column(Integer, default=0)
    text_generations = Column(Integer, default=0)
    image_generations = Column(Integer, default=0)
    video_generations = Column(Integer, default=0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_login = Column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    generations = relationship("GenerationHistory", back_populates="user", cascade="all, delete-orphan")
    api_keys = relationship("UserAPIKey", back_populates="user", cascade="all, delete-orphan")
    settings = relationship("UserSettings", back_populates="user", uselist=False, cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<User {self.username}>"


class GenerationHistory(Base):
    """
    Track all AI generations made by users
    """
    __tablename__ = "generation_history"
    
    # Primary Key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign Keys
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    
    # Generation Details
    prompt = Column(Text, nullable=False)
    media_type = Column(String, nullable=False)  # 'text', 'image', 'video'
    style = Column(String, nullable=True)  # 'creative', 'formal', 'realistic', etc.
    
    # Results
    result_url = Column(String, nullable=True)  # Path to generated file
    result_text = Column(Text, nullable=True)  # For text generations
    result_thumbnail = Column(String, nullable=True)  # Thumbnail for images/videos
    
    # Parameters Used
    parameters = Column(JSON, nullable=True)  # Stores temperature, max_tokens, etc.
    model_used = Column(String, nullable=True)  # 'gpt-4', 'stable-diffusion', 'kling-v1', etc.
    
    # Performance Metrics
    generation_time = Column(Float, nullable=True)  # Time taken in seconds
    tokens_used = Column(Integer, nullable=True)  # For text generations
    cost = Column(Float, nullable=True)  # Estimated cost of generation
    
    # Status
    status = Column(String, default="completed")  # 'pending', 'processing', 'completed', 'failed'
    error_message = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    user = relationship("User", back_populates="generations")
    feedback = relationship("GenerationFeedback", back_populates="generation", uselist=False, cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Generation {self.id}: {self.media_type} by User {self.user_id}>"


class GenerationFeedback(Base):
    """
    User feedback on generated content
    """
    __tablename__ = "generation_feedback"
    
    id = Column(Integer, primary_key=True, index=True)
    generation_id = Column(Integer, ForeignKey("generation_history.id", ondelete="CASCADE"), unique=True)
    
    # Ratings (1-5)
    rating = Column(Integer, nullable=True)  # Overall rating
    quality_rating = Column(Integer, nullable=True)  # Quality of output
    relevance_rating = Column(Integer, nullable=True)  # Relevance to prompt
    speed_rating = Column(Integer, nullable=True)  # Generation speed
    
    # Feedback
    comments = Column(Text, nullable=True)
    is_favorite = Column(Boolean, default=False)
    
    # Would they use it again?
    would_use_again = Column(Boolean, default=True)
    
    # Timestamp
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    generation = relationship("GenerationHistory", back_populates="feedback")
    
    def __repr__(self):
        return f"<Feedback for Generation {self.generation_id}: Rating {self.rating}>"


class UserAPIKey(Base):
    """
    Store API keys for different services (for advanced users)
    """
    __tablename__ = "user_api_keys"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    # Service type
    service = Column(String, nullable=False)  # 'openai', 'stability', 'replicate', 'kling', etc.
    
    # Encrypted API keys (in production, use encryption at rest)
    api_key_encrypted = Column(String, nullable=False)
    api_secret_encrypted = Column(String, nullable=True)
    
    # Usage limits (user can set their own limits)
    monthly_limit = Column(Integer, nullable=True)
    used_this_month = Column(Integer, default=0)
    
    # Status
    is_active = Column(Boolean, default=True)
    last_used = Column(DateTime(timezone=True), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="api_keys")
    
    def __repr__(self):
        return f"<API Key for {self.service} - User {self.user_id}>"


class UserSettings(Base):
    """
    User preferences and settings
    """
    __tablename__ = "user_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    
    # Default generation parameters
    default_text_style = Column(String, default="creative")
    default_temperature = Column(Float, default=0.7)
    default_max_tokens = Column(Integer, default=500)
    
    default_image_style = Column(String, default="realistic")
    default_image_size = Column(String, default="1024x1024")
    
    default_video_duration = Column(Integer, default=5)  # seconds
    default_video_resolution = Column(String, default="1080p")
    
    # UI Preferences
    theme = Column(String, default="dark")  # 'dark', 'light', 'system'
    language = Column(String, default="en")
    
    # Notifications
    email_notifications = Column(Boolean, default=True)
    generation_completed_notify = Column(Boolean, default=True)
    
    # Privacy
    save_history = Column(Boolean, default=True)
    public_profile = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="settings")
    
    def __repr__(self):
        return f"<Settings for User {self.user_id}>"


class SubscriptionPlan(Base):
    """
    Available subscription plans (for future monetization)
    """
    __tablename__ = "subscription_plans"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)  # 'free', 'pro', 'enterprise'
    description = Column(Text, nullable=True)
    
    # Limits
    text_generations_per_month = Column(Integer, default=50)
    image_generations_per_month = Column(Integer, default=20)
    video_generations_per_month = Column(Integer, default=5)
    
    max_text_length = Column(Integer, default=1000)  # max tokens
    max_image_resolution = Column(String, default="1024x1024")
    max_video_duration = Column(Integer, default=5)  # seconds
    
    # Features
    can_download = Column(Boolean, default=True)
    can_use_premium_models = Column(Boolean, default=False)
    can_use_custom_api_keys = Column(Boolean, default=False)
    
    # Pricing
    price_monthly = Column(Float, default=0.0)
    price_yearly = Column(Float, default=0.0)
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    def __repr__(self):
        return f"<Plan {self.name}>"


class UserSubscription(Base):
    """
    Track user subscriptions
    """
    __tablename__ = "user_subscriptions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    plan_id = Column(Integer, ForeignKey("subscription_plans.id"), nullable=False)
    
    # Subscription details
    start_date = Column(DateTime(timezone=True), server_default=func.now())
    end_date = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True)
    auto_renew = Column(Boolean, default=True)
    
    # Payment
    payment_method = Column(String, nullable=True)
    payment_id = Column(String, nullable=True)
    
    # Usage this month
    text_generations_used = Column(Integer, default=0)
    image_generations_used = Column(Integer, default=0)
    video_generations_used = Column(Integer, default=0)
    
    # Timestamps
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User")
    plan = relationship("SubscriptionPlan")
    
    def __repr__(self):
        return f"<Subscription User {self.user_id} - Plan {self.plan_id}>"


class SavedPrompt(Base):
    """
    Allow users to save favorite prompts
    """
    __tablename__ = "saved_prompts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    title = Column(String, nullable=True)
    prompt = Column(Text, nullable=False)
    media_type = Column(String, nullable=False)  # 'text', 'image', 'video'
    
    # Tags for organization
    tags = Column(JSON, nullable=True)  # ['ai', 'art', 'story']
    
    # Usage count
    times_used = Column(Integer, default=0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User")
    
    def __repr__(self):
        return f"<SavedPrompt {self.id} by User {self.user_id}>"


class APIUsageLog(Base):
    """
    Log all API calls for monitoring and billing
    """
    __tablename__ = "api_usage_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    generation_id = Column(Integer, ForeignKey("generation_history.id", ondelete="SET NULL"), nullable=True)
    
    # API called
    service = Column(String, nullable=False)  # 'openai', 'stability', 'kling', etc.
    endpoint = Column(String, nullable=False)
    model = Column(String, nullable=True)
    
    # Request/Response
    request_size = Column(Integer, nullable=True)  # in bytes
    response_size = Column(Integer, nullable=True)  # in bytes
    response_time = Column(Float, nullable=True)  # in seconds
    
    # Cost
    cost = Column(Float, nullable=True)
    
    # Status
    status_code = Column(Integer, nullable=True)
    success = Column(Boolean, default=True)
    error_message = Column(Text, nullable=True)
    
    # Timestamp
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    def __repr__(self):
        return f"<APILog {self.service} - {self.created_at}>"


# Create all tables (this will be called from main.py)
def create_tables(engine):
    """Create all database tables"""
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created successfully!")


# Drop all tables (use with caution!)
def drop_tables(engine):
    """Drop all database tables (for testing only)"""
    Base.metadata.drop_all(bind=engine)
    print("⚠️ All database tables dropped!")