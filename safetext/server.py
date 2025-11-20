# server.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import pipeline
import uvicorn

app = FastAPI(title="SafeText Guardian Local Model")

# Allow calls from browser/extension (relax for local dev; tighten later)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model once
# Use top_k=None to get all labels, then we'll pick the best one
classifier = pipeline(
    "text-classification",
    model="unitary/toxic-bert",
    tokenizer="unitary/toxic-bert",
    top_k=None,  # Get all labels to find the best match
)

class Req(BaseModel):
    text: str

def map_to_five_best(output, thresh=0.10):
    """
    output: list of dicts like [{'label': 'toxic', 'score': 0.98}, ...] or single dict
    returns the category if score >= thresh, else None
    Lower threshold = more sensitive detection
    """
    if not output:
        print(f"[map_to_five_best] Empty output")
        return None
    
    # Handle both list and single dict
    predictions = output if isinstance(output, list) else [output]
    
    print(f"[map_to_five_best] Received {len(predictions)} predictions")
    
    # Map the label to a category - handle various label formats
    category_map = {
        "toxic": "Toxicity",
        "severe_toxic": "Toxicity",
        "severe_toxicity": "Toxicity",
        "insult": "Harassment/Insult",
        "identity_hate": "Hate/Identity",
        "identity_attack": "Hate/Identity",
        "threat": "Threat/Violence",
        "obscene": "Profanity/Obscene",
        "sexual_explicit": "Profanity/Obscene",
        "hate": "Hate/Identity",
        "harassment": "Harassment/Insult",
        "violence": "Threat/Violence",
    }
    
    # Process all predictions and find the best match
    best_match = None
    best_score = 0.0
    
    for pred in predictions:
        if not isinstance(pred, dict):
            continue
            
        label = pred.get("label", "").lower().strip()
        score = float(pred.get("score", 0.0))
        
        print(f"[map_to_five_best] Checking label: '{label}', score: {score}")
        
        # Skip if score is too low
        if score < thresh:
            continue
        
        # Handle label formats like "LABEL_0", "LABEL_1", etc.
        if label.startswith("label_"):
            # If score is high enough, treat as toxic
            if score > best_score:
                best_match = {"category": "Toxicity", "score": score}
                best_score = score
            continue
        
        # Find matching category
        category = None
        for key, cat in category_map.items():
            key_lower = key.lower()
            # Check if key matches label (exact match or contains)
            if label == key_lower or key_lower in label or label.startswith(key_lower):
                category = cat
                print(f"[map_to_five_best] Matched label '{label}' to category '{category}' via key '{key}'")
                break
        
        # If no category found but score is high, default to "Toxicity"
        if not category:
            category = "Toxicity"
            print(f"[map_to_five_best] Unknown label '{label}' with high score {score}, defaulting to Toxicity")
        
        # Update best match if this score is higher
        if score > best_score:
            best_match = {"category": category, "score": score}
            best_score = score
            print(f"[map_to_five_best] Updated best match: {best_match}")
    
    if best_match:
        print(f"[map_to_five_best] Final result: {best_match}")
        return best_match
    else:
        print(f"[map_to_five_best] No predictions above threshold {thresh}")
        return None

def run_classifier(text: str):
    if not text or not text.strip():
        raise HTTPException(status_code=400, detail="text empty")
    output = classifier(text)
    # With top_k=None, output can be:
    # - A list of lists: [[{label: 'toxic', score: 0.95}, ...]] (when text is a list)
    # - A list of dicts: [{label: 'toxic', score: 0.95}, ...] (when text is a string)
    # - A single dict: {label: 'toxic', score: 0.95} (shouldn't happen with top_k=None)
    
    # Handle nested list case (when classifier receives a list)
    if isinstance(output, list) and len(output) > 0:
        # If first element is also a list, unwrap it
        if isinstance(output[0], list):
            output = output[0]
        # Now output should be a list of dicts
        return output
    # If it's a single dict (shouldn't happen with top_k=None), wrap it
    return [output] if isinstance(output, dict) else output

@app.post("/classify")
async def classify(req: Req):
    try:
        output = run_classifier(req.text)
        best = map_to_five_best(output, thresh=0.10)  # Lower threshold (0.10) for better detection of subtle toxicity
        print(f"[CLASSIFY] Text: {req.text[:50]}... | Output: {output} | Result: {best}")
        return {"result": best}
    except Exception as e:
        print(f"[CLASSIFY ERROR] {str(e)}")
        raise HTTPException(status_code=500, detail=f"Classification error: {str(e)}")

@app.get("/classify")
async def classify_get(text: str):
    try:
        output = run_classifier(text)
        best = map_to_five_best(output, thresh=0.10)  # Lower threshold for better detection
        print(f"[CLASSIFY GET] Text: {text[:50]}... | Output: {output} | Result: {best}")
        return {"result": best}
    except Exception as e:
        print(f"[CLASSIFY GET ERROR] {str(e)}")
        raise HTTPException(status_code=500, detail=f"Classification error: {str(e)}")

@app.post("/classify/debug")
async def classify_debug(req: Req):
    """Debug endpoint to see raw model output"""
    try:
        output = run_classifier(req.text)
        best = map_to_five_best(output, thresh=0.15)
        return {
            "text": req.text,
            "raw_output": output,
            "mapped_result": best,
            "threshold_used": 0.15
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Test the classifier with a simple input
        test_output = classifier("test")
        return {
            "status": "healthy",
            "model_loaded": True,
            "model_type": "unitary/toxic-bert"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "model_loaded": False,
            "error": str(e)
        }

if __name__ == "__main__":
    print("=" * 50)
    print("SafeText Guardian ML Server")
    print("=" * 50)
    print("Loading model: unitary/toxic-bert")
    print("This may take a minute on first run...")
    print("=" * 50)
    uvicorn.run("server:app", host="127.0.0.1", port=8001, workers=1)
