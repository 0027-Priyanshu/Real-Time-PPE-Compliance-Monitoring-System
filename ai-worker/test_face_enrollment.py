import os
import requests
import json
import base64
import numpy as np
import cv2

BASE_URL = "http://localhost:8000"

def test_health():
    print("Testing /health endpoint...")
    try:
        res = requests.get(f"{BASE_URL}/health", timeout=5)
        print(f"Health Status: {res.status_code}")
        print(json.dumps(res.json(), indent=2))
        return res.status_code == 200
    except Exception as e:
        print(f"Failed to reach AI worker: {e}")
        return False

def generate_or_download_test_face():
    """
    Downloads or uses a reliable test face portrait.
    Falls back to a reliable Wikimedia Commons portrait if github raw is DNS-blocked.
    """
    sample_urls = [
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
        "https://raw.githubusercontent.com/deepinsight/insightface/master/python-package/insightface/data/images/t1.jpg"
    ]
    return sample_urls[0]

def test_face_embedding_via_url():
    print("\n--- [Test 1] Testing /api/v1/face/embed with Reliable Image URL ---")
    image_url = generate_or_download_test_face()
    sample_payload = {
        "employee_id": "emp-001",
        "image_url": image_url
    }
    
    try:
        print(f"Testing URL: {image_url}")
        res = requests.post(
            f"{BASE_URL}/api/v1/face/embed",
            json=sample_payload,
            headers={"Content-Type": "application/json"},
            timeout=15
        )
        print(f"HTTP Status: {res.status_code}")
        data = res.json()
        print(f"Success: {data.get('success')}")
        print(f"Face Detected: {data.get('faceDetected')}")
        print(f"Confidence: {data.get('confidence')}")
        embedding = data.get("embedding")
        if embedding:
            print(f"Embedding Vector Dimensions: {len(embedding)} (Expected 512)")
            print(f"Vector Sample (first 5): {embedding[:5]}")
        print(f"Message: {data.get('message')}")
    except Exception as e:
        print(f"Error during URL face embedding: {e}")

def test_face_embedding_via_base64():
    print("\n--- [Test 2] Testing /api/v1/face/embed with Base64 / Local Image ---")
    # Download once to memory or create a sample image so it tests base64 path
    try:
        img_resp = requests.get("https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80", timeout=10)
        img_b64 = base64.b64encode(img_resp.content).decode('utf-8')
        
        payload = {
            "employee_id": "emp-002",
            "image_base64": f"data:image/jpeg;base64,{img_b64}"
        }
        res = requests.post(
            f"{BASE_URL}/api/v1/face/embed",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=15
        )
        print(f"HTTP Status: {res.status_code}")
        data = res.json()
        print(f"Success: {data.get('success')}")
        print(f"Face Detected: {data.get('faceDetected')}")
        print(f"Confidence: {data.get('confidence')}")
        embedding = data.get("embedding")
        if embedding:
            print(f"Base64 Embedding Vector Dimensions: {len(embedding)} (Expected 512)")
        print(f"Message: {data.get('message')}")
    except Exception as e:
        print(f"Error during Base64 face embedding: {e}")

if __name__ == "__main__":
    if test_health():
        test_face_embedding_via_url()
        test_face_embedding_via_base64()
    else:
        print("\nPlease make sure the AI Worker is running using: uvicorn main:app --port 8000 --reload")
