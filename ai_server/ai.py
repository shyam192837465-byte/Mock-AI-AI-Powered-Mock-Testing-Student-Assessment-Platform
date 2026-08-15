from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

HF_TOKEN = os.getenv("HF_TOKEN")

API_URL = "https://router.huggingface.co/v1/chat/completions"

HEADERS = {
    "Authorization": f"Bearer {HF_TOKEN}",
    "Content-Type": "application/json"
}
# print("HF:",HF_TOKEN)
@app.route("/ai/chat", methods=["POST"])
def chat():
    data = request.get_json()
    user_message = data.get("message", "").strip()

    if not user_message:
        return jsonify({"reply": "Please ask something."})

    payload = {
        "model": "openai/gpt-oss-20b:groq",
        "messages": [
            {"role": "user", "content": user_message}
        ],
        "temperature": 0.7,
        "max_tokens": 1000,
        # "reasoning" :{"exclude":True}
    }

    try:
        response = requests.post(API_URL, headers=HEADERS, json=payload)

        print("STATUS:", response.status_code)
        print("TEXT:", response.text)

        result = response.json()

        if "choices" in result:
            reply = result["choices"][0]["message"]["content"]
        else:
            reply = str(result)

        return jsonify({"reply": reply})

    except Exception as e:
        print("ERROR:", e)
        return jsonify({"reply": "AI service unavailable"}), 500


if __name__ == "__main__":
    app.run(port=8000, debug=True)
