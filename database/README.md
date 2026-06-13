# ✨ AI Content Studio ✨

### *Generate Text, Images, and Videos – All in One Place*
s
![React](https://img.shields.io/badge/React-18-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104-green)
![Tailwind](https://img.shields.io/badge/Tailwind-3.3-cyan)
![SQLite](https://img.shields.io/badge/SQLite-3-blue)

---

## 📌 What is AI Content Studio?

A full-stack web application that combines **text, image, and video generation** into a single platform. No more switching between ChatGPT, Midjourney, and Runway.

---

## ✨ Features

| Feature | Description | Status |
|---------|-------------|--------|
| 📝 Text Generation | Stories, poems, code using Google Gemini | ✅ Working |
| 🎨 Image Generation | Text-to-image using Stability AI | ✅ Working |
| 🎬 Video Generation | API-ready with demo support | ✅ Ready |
| 🎤 Voice Input | Speak your prompts | ✅ Working |
| 📜 History Tracking | All generations saved | ✅ Working |
| ⭐ Favorites | Save what you love | ✅ Working |
| 📥 One-Click Download | Save your creations | ✅ Working |
| 🔐 Secure Auth | JWT + bcrypt | ✅ Working |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Tailwind CSS + Framer Motion |
| Backend | FastAPI (Python) + Uvicorn |
| Database | SQLite + SQLAlchemy |
| Authentication | JWT + bcrypt |
| Text AI | Google Gemini API |
| Image AI | Stability AI |
| Voice Input | Web Speech API |

---
---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- Git

### Backend Setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux
pip install -r requirements.txt
uvicorn app.main:app --reload

Frontend Setup
bash
cd frontend
npm install
npm start
Environment Variables
Create .env file in backend folder:

env
GEMINI_API_KEY=your_gemini_key_here
STABILITY_API_KEY=your_stability_key_here
SECRET_KEY=your_secret_key_here

Demo Login
Username: testuser

Password: password123

🎯 What I Learned
Integrating multiple AI APIs (Gemini, Stability AI)

Building async FastAPI endpoints

Implementing JWT authentication with bcrypt

Creating voice input using Web Speech API

Managing state in React

Responsive design with Tailwind CSS

Handling API failures with fallbacks

🔮 Future Plans
Real video API integration (Runway, Kling AI)

User profiles and settings

Share generations with others

Export to PDF and other formats

Mobile app with React Native

🤝 Connect With Me
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-blue)](https://www.linkedin.com/in/varsha-dwivedi-ab6207380)

<div align="center">
⭐ Star this repo if you found it useful! ⭐

Built with ☕ and late nights

</div> ```