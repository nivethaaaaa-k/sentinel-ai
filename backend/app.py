from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import os

app = Flask(__name__)
CORS(app)

# Load trained AI model
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(BASE_DIR, "saved_models", "threat_detector.pkl")

with open(model_path, "rb") as f:
    model = pickle.load(f)


@app.route("/")
def home():
    return "SentinelAI Backend Running Successfully!"


@app.route("/analyze-text", methods=["POST"])
def analyze_text():
    import json
    from datetime import datetime

    data = request.get_json()
    text = data.get("text", "")

    prediction = model.predict([text])[0]
    confidence = round(max(model.predict_proba([text])[0]) * 100, 2)

    if prediction == 1:
        result = {
            "prediction": "Phishing Detected",
            "confidence": confidence,
            "risk": "High" if confidence > 85 else "Medium",
            "reason": "AI model classified this message as phishing."
        }
    else:
        result = {
            "prediction": "Safe",
            "confidence": confidence,
            "risk": "Low",
            "reason": "AI model classified this message as safe."
        }

    # Save scan history
    history_path = os.path.join(BASE_DIR, "data", "history.json")

    try:
        with open(history_path, "r") as f:
            history = json.load(f)
    except:
        history = []

    history.append({
        "time": datetime.now().strftime("%d-%m-%Y %H:%M:%S"),
        "text": text,
        "prediction": result["prediction"],
        "confidence": result["confidence"],
        "risk": result["risk"]
    })

    with open(history_path, "w") as f:
        json.dump(history, f, indent=4)

    return jsonify(result)

@app.route("/history", methods=["GET"])
def get_history():
    import json

    history_path = os.path.join(BASE_DIR, "data", "history.json")

    try:
        with open(history_path, "r") as f:
            history = json.load(f)
    except:
        history = []

    return jsonify(history)

if __name__ == "__main__":
    app.run(debug=True)