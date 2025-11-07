#!/usr/bin/env python3
"""Test the mapping function directly"""

def map_to_five_best(output, thresh=0.15):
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
            print(f"[map_to_five_best] Score {score} below threshold {thresh}, skipping")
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

# Test with the actual output from the server
test_output = [{'label': 'toxic', 'score': 0.9955483675003052}]
print("Testing with:", test_output)
result = map_to_five_best(test_output, thresh=0.15)
print("\nResult:", result)

