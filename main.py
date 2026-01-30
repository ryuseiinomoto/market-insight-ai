from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
import logic
import os

app = FastAPI()

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Templates
templates = Jinja2Templates(directory="templates")

# Data Models
class AnalyzeRequest(BaseModel):
    title: str
    body: str
    length_limit: int
    language: str

class ChatRequest(BaseModel):
    article_context: str
    user_question: str
    history: list

# In-memory storage
saved_articles = []

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    print("GET / request received")
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/api/news")
async def get_news(keyword: str, max_results: int = 5, language: str = 'Japanese'):
    print(f"GET /api/news: keyword={keyword}, max={max_results}, lang={language}")
    try:
        results = await logic.fetch_news_rss(keyword, max_results, language)
        print(f"Fetch success: {len(results)} articles found")
        return results
    except Exception as e:
        print(f"Error in get_news: {e}")
        return []

@app.post("/api/analyze")
async def analyze_article(request: AnalyzeRequest):
    print(f"POST /api/analyze: {request.title[:20]}...")
    try:
        result = await logic.analyze_article_ai(request.title, request.body, request.length_limit, request.language)
        print("Analysis success")
        return result
    except Exception as e:
        print(f"Error in analyze_article: {e}")
        return {"summary": "Error", "sentiment": "Neutral", "impact": 1}

@app.post("/api/chat")
async def chat(request: ChatRequest):
    print(f"POST /api/chat: {request.user_question} (history len: {len(request.history)})")
    try:
        response = await logic.chat_with_article(request.article_context, request.user_question, request.history)
        print("Chat successful")
        return response
    except Exception as e:
        print(f"Error in chat: {e}")
        return "Error processing chat."

@app.get("/api/saved")
async def get_saved_articles():
    print(f"GET /api/saved: returning {len(saved_articles)} items")
    return saved_articles

@app.post("/api/save")
async def save_article(item: dict):
    print(f"POST /api/save: {item.get('title')}")
    # Check for duplicates
    if not any(x['url'] == item['url'] for x in saved_articles):
        saved_articles.append(item)
        print("Article saved")
        return {"status": "success", "message": "Article saved"}
    print("Duplicate article, not saved")
    return {"status": "info", "message": "Article already saved"}

class DeleteRequest(BaseModel):
    url: str

@app.post("/api/delete_saved")
async def delete_saved_article(request: DeleteRequest):
    print(f"POST /api/delete_saved: {request.url}")
    global saved_articles
    initial_len = len(saved_articles)
    saved_articles = [article for article in saved_articles if article['url'] != request.url]
    
    if len(saved_articles) < initial_len:
        print("Article deleted")
        return {"status": "success", "message": "Deleted"}
    else:
        print("Article not found for deletion")
        return {"status": "error", "message": "Not found"}

@app.post("/api/clear_saved")
async def clear_saved():
    print("POST /api/clear_saved")
    saved_articles.clear()
    return {"status": "success", "message": "Cleared"}
