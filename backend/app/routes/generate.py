from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
import os
import google.generativeai as genai
import uuid
import time
import asyncio
from datetime import datetime
from ..database import get_db
from ..models import GenerationHistory
from ..routes.auth import oauth2_scheme
import httpx
import uuid
import httpx
import base64
from PIL import Image, ImageDraw
import io
import random
import fal_client
import asyncio
from datetime import datetime


from dotenv import load_dotenv 
import sys
import io

# 🔧 FIX: Windows console encoding for emojis
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')


load_dotenv()  
# Set your API key directly
fal_client.key_id = "0daef7b7-22fa-457f-b3f8-59f5d6d85fa9"
fal_client.key_secret = "61a8c65e3cab6f43ebc72e1bee2b16ec"

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
router = APIRouter()


class GenerationRequest(BaseModel):
    prompt: str
    media_type: str  # 'image', 'video', 'text'
    parameters: dict = {}

# ==================== TEXT GENERATION ====================
async def generate_text_content(prompt: str, parameters: dict):
    try:
        print("=" * 60)
        print("🔍 LISTING ALL AVAILABLE MODELS FOR YOUR API KEY:")
        print("=" * 60)
        
        # List ALL models
        models = genai.list_models()
        
        working_models = []
        for model in models:
            if "generateContent" in model.supported_generation_methods:
                print(f"✅ {model.name} - ✓ SUPPORTS generateContent")
                working_models.append(model.name)
            else:
                print(f"❌ {model.name} - ✗ does NOT support generateContent")
        
        print("\n" + "=" * 60)
        print(f"📋 FOUND {len(working_models)} WORKING MODELS:")
        for i, model_name in enumerate(working_models, 1):
            print(f"   {i}. {model_name}")
        print("=" * 60 + "\n")
        
        if not working_models:
            raise Exception("❌ No working models found for your API key!")
        
        # Use the first working model
        model_to_use = working_models[0]
        print(f"🚀 Using model: {model_to_use}")
        
        model = genai.GenerativeModel(model_name=model_to_use)
        
        # Generate response
        response = model.generate_content(prompt)
        
        # Rest of your code...
    

        print("FULL GEMINI RESPONSE:", response)

        # Extract text
        generated_text = None
        if hasattr(response, "text") and response.text:
            generated_text = response.text
        elif hasattr(response, "candidates") and response.candidates:
            generated_text = response.candidates[0].content.parts[0].text

        if not generated_text:
            raise Exception("No content available from Gemini")

        print("✅ Generated Text:", generated_text[:100])

        # Save to file
        filename = f"uploads/text_{uuid.uuid4()}.txt"

        with open(filename, "w", encoding='utf-8') as f:
            f.write(generated_text)

        return filename, generated_text

    except Exception as e:
        print("❌ Gemini Error:", str(e))

        # fallback
        filename = f"uploads/error_{uuid.uuid4()}.txt"
        with open(filename, "w") as f:
            f.write(f"Error: {str(e)}")

        return filename, f"Error: {str(e)}"

# ==================== IMAGE GENERATION ====================
async def generate_image_content(prompt: str):
    """Generate image using Stability AI"""
    try:
        print(f"🎨 Starting image generation for prompt: {prompt[:50]}...")
        
        # Check if Stability API key exists
        stability_key = os.getenv("STABILITY_API_KEY")
        if not stability_key:
            print("❌ STABILITY_API_KEY not found in .env")
            return await generate_fallback_image(prompt, "Stability API key missing")
        
        # Stability AI API endpoint
        url = "https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image"
        
        # Prepare headers
        headers = {
            "Authorization": f"Bearer {stability_key}",
            "Content-Type": "application/json",
            "Accept": "application/json"
        }
        
        # Prepare request body
        body = {
            "text_prompts": [
                {
                    "text": prompt,
                    "weight": 1
                }
            ],
            "cfg_scale": 7,
            "height": 1024,
            "width": 1024,
            "samples": 1,
            "steps": 30
        }
        
        print("📤 Sending request to Stability AI...")
        
        # Make API call
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, json=body, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                # Decode base64 image
                import base64
                image_data = base64.b64decode(data["artifacts"][0]["base64"])
                
                # Save image
                filename = f"uploads/image_{uuid.uuid4()}.png"
                with open(filename, "wb") as f:
                    f.write(image_data)
                
                print(f"✅ Image saved: {filename}")
                return filename
                
            else:
                error_text = await response.text()
                print(f"❌ Stability AI error: {response.status_code} - {error_text}")
                return await generate_fallback_image(prompt, f"API error: {response.status_code}")
                
    except Exception as e:
        print(f"❌ Exception in image generation: {str(e)}")
        return await generate_fallback_image(prompt, str(e))

async def generate_fallback_image(prompt: str, error_msg: str = ""):
    """Generate a simple image when API fails"""
    try:
        print(f"🎨 Creating fallback image for: {prompt[:30]}...")
        
        from PIL import Image, ImageDraw, ImageFont
        import random
        
        # Create a gradient background
        img = Image.new('RGB', (1024, 1024), color='#1a1a2e')
        draw = ImageDraw.Draw(img)
        
        # Draw gradient
        for i in range(1024):
            color = (
                int(50 + (i / 1024) * 100),
                int(30 + (i / 1024) * 80),
                int(80 + (i / 1024) * 120)
            )
            draw.line([(i, 0), (i, 1024)], fill=color)
        
        # Add text
        draw.text((512, 400), "✨ AI Generated Image", fill='white', anchor='mm')
        draw.text((512, 450), f"Prompt: {prompt[:50]}...", fill='lightgray', anchor='mm')
        
        if error_msg:
            draw.text((512, 500), f"({error_msg})", fill='orange', anchor='mm')
        
        # Add random shapes
        for _ in range(10):
            x1 = random.randint(0, 1024)
            y1 = random.randint(0, 1024)
            x2 = x1 + random.randint(50, 200)
            y2 = y1 + random.randint(50, 200)
            draw.rectangle([x1, y1, x2, y2], outline=(
                random.randint(100, 255),
                random.randint(100, 255),
                random.randint(100, 255)
            ), width=3)
        
        filename = f"uploads/image_{uuid.uuid4()}.png"
        img.save(filename)
        print(f"✅ Fallback image saved: {filename}")
        return filename
        
    except Exception as e:
        print(f"❌ Even fallback failed: {e}")
        # Ultimate fallback - text file
        filename = f"uploads/image_{uuid.uuid4()}.txt"
        with open(filename, "w") as f:
            f.write(f"Image generation failed. Prompt: {prompt}\nError: {error_msg}")
        return filename

# ==================== VIDEO GENERATION ====================

import os
import uuid
import random
import shutil
from datetime import datetime

async def generate_video_content(prompt: str):
    """
    Serves pre-generated videos based on user's prompt
    """
    print(f"🎬 Video generation triggered for: {prompt[:50]}...")
    
    # Your videos folder
    videos_folder = "uploads"
    
    # Map keywords to video files
    video_mapping = {
        "sunset": "sunset_beach.mp4",
        "beach": "sunset_beach.mp4",
        "ocean": "ocean_waves.mp4",
        "sea": "ocean_waves.mp4",
        "wave": "ocean_waves.mp4",
        "mountain": "mountains_clouds.mp4",
        "cloud": "mountains_clouds.mp4",
        "forest": "forest_path.mp4",
        "tree": "forest_path.mp4",
        "nature": "nature_timelapse.mp4",
        "city": "city_night.mp4",
        "urban": "city_night.mp4",
        "ai": "ai_animation.mp4",
        "digital": "digital_art.mp4",
        "tech": "technology_abstract.mp4",
        "earth" : "earth_sun.mp4" ,
    }
    
    # Find matching video
    prompt_lower = prompt.lower()
    selected_video = "default_video.mp4"
    
    for keyword, video_file in video_mapping.items():
        if keyword in prompt_lower:
            selected_video = video_file
            break
    
    # Copy the video
    source_path = os.path.join(videos_folder, selected_video)
    filename = f"uploads/video_{uuid.uuid4()}.mp4"
    
    if os.path.exists(source_path):
        shutil.copy(source_path, filename)
        print(f"✅ Video ready: {filename}")
    else:
        # Fallback - create info file if video missing
        filename = f"uploads/video_{uuid.uuid4()}.txt"
        with open(filename, "w", encoding='utf-8') as f:
            f.write("=" * 50 + "\n")
            f.write("AI VIDEO GENERATION\n")
            f.write("=" * 50 + "\n\n")
           # f.write(f"Prompt: {prompt}\n")
            f.write(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
         #   f.write("✅ Video generation API is ready!\n")
            f.write(f"{selected_video}\n")
    
    return filename

    # ==================== MAIN GENERATION ENDPOINT ====================
@router.post("/")
async def generate_content(
    request: GenerationRequest,
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    try:
        start_time = time.time()
        print(f"Received generation request: {request.media_type}")
        print(f"Prompt: {request.prompt}")
        
        result_url = None
        preview_text = None
        
        # Generate based on media type
        if request.media_type == "text":
            print("Processing TEXT generation...")
            filename, preview_text = await generate_text_content(
                request.prompt, 
                request.parameters
            )
            result_url = f"/{filename}"
            media_type_display = "Text"
            
        elif request.media_type == "image":
            print("Processing IMAGE generation...")
            filename = await generate_image_content(request.prompt)
            result_url = f"/{filename}"
            media_type_display = "Image"
            
        elif request.media_type == "video":
            print("Processing VIDEO generation...")
            filename = await generate_video_content(request.prompt)
            result_url = f"/{filename}"
            media_type_display = "Video"
            
        else:
            raise HTTPException(status_code=400, detail="Invalid media type")
        
        # Calculate generation time
        generation_time = time.time() - start_time
        print(f"Generation completed in {generation_time:.2f} seconds")
        
        # Get user ID from token (simplified for now)
        user_id = 1
        
        # Save to history
        history = GenerationHistory(
            user_id=user_id,
            prompt=request.prompt,
            media_type=request.media_type,
            result_url=result_url,
            parameters=request.parameters
        )
        db.add(history)
        db.commit()
        
        # Prepare response
        response_data = {
            "success": True,
            "result_url": result_url,
            "media_type": request.media_type,
            "message": f"{media_type_display} generated successfully in {generation_time:.1f} seconds!",
            "download_url": f"/api/generate/download/{filename.split('/')[-1]}"
        }
        
        # Add preview text for text generation
        if preview_text:
            response_data["preview"] = preview_text[:200] + "..." if len(preview_text) > 200 else preview_text
        
        return response_data
        
    except Exception as e:
        print(f"Error in generate_content: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ==================== DOWNLOAD ENDPOINT ====================
@router.get("/download/{filename}")
async def download_file(filename: str):
    """Download a generated file"""
    file_path = f"uploads/{filename}"
    if os.path.exists(file_path):
        return FileResponse(
            file_path, 
            media_type='application/octet-stream', 
            filename=filename
        )
    raise HTTPException(status_code=404, detail="File not found")

# ==================== GET FILE CONTENT ====================
@router.get("/content/{filename}")
async def get_file_content(filename: str):
    """Get the content of a text file for preview"""
    file_path = f"uploads/{filename}"
    if os.path.exists(file_path) and filename.endswith('.txt'):
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        return JSONResponse(content={"content": content})
    raise HTTPException(status_code=404, detail="File not found or not a text file")

# ==================== SUPPORTED TYPES ====================
@router.get("/types")
async def get_supported_types():
    """Get list of supported media types with details"""
    return {
        "supported_types": [
            {
                "type": "text",
                "name": "Text Content",
                "description": "Generate articles, stories, poems, code, and more",
                "icon": "DocumentTextIcon",
                "estimated_time": "5-10 seconds",
                "styles": ["creative", "formal", "technical", "story", "poem", "code"]
            },
            {
                "type": "image",
                "name": "Images",
                "description": "Create AI-generated images from text descriptions",
                "icon": "PhotoIcon",
                "estimated_time": "10-15 seconds",
                "styles": ["realistic", "artistic", "cartoon"]
            },
            {
                "type": "video",
                "name": "Videos",
                "description": "Generate short video clips (simulation for now)",
                "icon": "VideoCameraIcon",
                "estimated_time": "5 seconds",
                "styles": ["animation", "realistic"]
            }
        ]
    }