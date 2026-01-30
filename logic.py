import asyncio
import os
import urllib.parse
import feedparser
from openai import AsyncOpenAI
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize OpenAI Client (Async)
try:
    api_key = os.getenv("OPENAI_API_KEY")
    client = AsyncOpenAI(api_key=api_key)
except Exception:
    client = None

async def fetch_news_rss(keyword: str, max_results: int = 5, language: str = 'Japanese'):
    """Fetch news from Google News RSS in a non-blocking way."""
    def _fetch():
        try:
            encoded_keyword = urllib.parse.quote(keyword)
            # Fetch generic Japanese news
            # Added when:7d for freshness
            if language == 'English':
                url = f"https://news.google.com/rss/search?q={encoded_keyword}%20when:7d&hl=en-US&gl=US&ceid=US:en"
            elif language == 'German':
                url = f"https://news.google.com/rss/search?q={encoded_keyword}%20when:7d&hl=de&gl=DE&ceid=DE:de"
            else:
                url = f"https://news.google.com/rss/search?q={encoded_keyword}%20when:7d&hl=ja&gl=JP&ceid=JP:ja"
            feed = feedparser.parse(url)
            
            # Sort by published date desc (newest first)
            # feedparser usually provides 'published_parsed' as a struct_time
            if feed.entries and 'published_parsed' in feed.entries[0]:
                feed.entries.sort(key=lambda x: x.published_parsed, reverse=True)
                
            return feed.entries[:max_results]
        except Exception as e:
            print(f"Error fetching news: {e}")
            return []
    
    # Run I/O bound task in executor
    entries = await asyncio.to_thread(_fetch)
    
    results = []
    for entry in entries:
        results.append({
            "title": entry.title,
            "url": entry.link,
            "body": entry.get('summary', entry.get('description', '')),
            "date": entry.get('published', 'Unknown Date'),
            "source": entry.get('source', {}).get('title', 'Google News')
        })
    return results

def parse_analysis_text(text: str):
    lines = text.strip().split('\n')
    result = {"summary": "N/A", "sentiment": "Neutral", "impact": 1}
    for line in lines:
        clean_line = line.strip()
        if clean_line.startswith("Summary:"):
            result["summary"] = clean_line.replace("Summary:", "").strip()
        elif clean_line.startswith("Sentiment:"):
            result["sentiment"] = clean_line.replace("Sentiment:", "").strip()
        elif clean_line.startswith("Impact:"):
            try:
                result["impact"] = int(clean_line.replace("Impact:", "").strip())
            except:
                pass
    return result

async def analyze_article_ai(title: str, body: str, length_limit: int = 200, language: str = 'Japanese'):
    if not client:
        return {"summary": "Error: Configure OpenAI API Key.", "sentiment": "Neutral", "impact": 1}

    prompt = f"""
    You are an economics student analyzing market trends.
    Read the following news article title and snippet/body.
    
    Title: {title}
    Content: {body}
    
    Input text is just a snippet. You MUST use your own internal knowledge about the topic/company to expand the analysis significantly.
    Provide detailed background context, market history, and future predictions to meet the target length of {length_limit} characters/words.
    Do not simply summarize the snippet. Write a full comprehensive report.
    
    Please provide:
    1. A summary focusing on market impact and competitor landscape. The summary should be approximately {length_limit} characters/words long in {language}.
       IMPORTANT: You MUST write the summary in {language}. If the input snippet is short, use your knowledge to elaborate on the background context, economic implications, and competitor moves to ensure the summary is detailed and meets the {length_limit} requirement. Strictly adhere to the character/word count limit, especially for German.
    2. Sentiment score (Positive/Negative/Neutral).
    3. Market Impact Score (1-5, where 5 is huge impact).
    
    Output format should be strictly:
    Summary: [Your summary here]
    Sentiment: [Positive/Negative/Neutral]
    Impact: [1-5]
    """

    try:
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=4000
        )
        content = response.choices[0].message.content
        # Depending on how logic separation is done, parse_analysis_text could be internal or used by caller.
        # Since analyze_article_ai returns a dict in original code (via parse call), let's keep it that way.
        return parse_analysis_text(content)
    except Exception as e:
        print(f"Error analyzing: {e}")
        return {"summary": f"Error: {e}", "sentiment": "Neutral", "impact": 1}

async def chat_with_article(article_context: str, user_question: str, history: list):
    if not client:
        return "Error: OpenAI API Key is not configured."

    system_prompt = f"""
    You are an economics analyst. 
    Based on the following article information, please answer the user's question.
    If the information is not in the article, please supplement it with general knowledge, but clarify that it is general knowledge.
    
    Article Context:
    {article_context}
    """

    messages = [{"role": "system", "content": system_prompt}]
    
    # Add history to context
    if history:
        messages.extend(history)
    
    # Add current question
    messages.append({"role": "user", "content": user_question})

    try:
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.7,
            max_tokens=1000
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"Error: {str(e)}"
