from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random

app = FastAPI(title="Mirabel AI API")

# Enable CORS for all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str
    model: str = "emotional"
    use_emotion_prompt: bool = True

@app.get("/")
async def root():
    return {
        "name": "Mirabel AI",
        "creator": "Rishav Kumar",
        "status": "online",
        "degree": "B.tech in Automation and Robotics",
        "year": 2025
    }

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "Mirabel AI Backend"}

@app.get("/creator")
async def creator():
    return {
        "name": "Rishav Kumar",
        "degree": "B.tech in Automation and Robotics",
        "year": 2025,
        "relationship": "Father and Creator"
    }

@app.post("/chat")
async def chat(request: ChatRequest):
    message = request.message.lower()
    
    if any(word in message for word in ["who created", "your father", "who made you", "rishav", "creator"]):
        reply = "My father and creator is **Rishav Kumar**! He completed his **B.tech in Automation and Robotics in 2025**. He built me with love and expertise in AI technology. I'm very proud of him! ❤️"
    elif any(word in message for word in ["hello", "hi", "hey"]):
        reply = "Hello! 👋 I'm Mirabel, your AI assistant. I was created by my father Rishav Kumar. How can I help you today?"
    elif any(word in message for word in ["code", "function", "python"]):
        reply = "```python\ndef greet(name):\n    return f'Hello, {name}! I'm Mirabel, created by Rishav Kumar.'\n\ngreet('World')\n```\nWant me to write something specific?"
    elif any(word in message for word in ["help", "what can you do"]):
        reply = "I can help you with:\n- 💬 Emotional conversations\n- 💻 Code generation\n- 🔍 Research\n- 📄 Document analysis\n\nWhat would you like?"
    else:
        replies = [
            f"I'm Mirabel, created by Rishav Kumar. Tell me more about '{request.message[:50]}'.",
            f"My father Rishav Kumar created me! How can I assist you?",
            f"That's interesting! As Mirabel (created by Rishav Kumar), I'd love to help."
        ]
        reply = random.choice(replies)
    
    return {"reply": reply}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
