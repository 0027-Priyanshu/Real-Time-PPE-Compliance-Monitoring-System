#!/bin/bash
set -e

MODEL_NAME="buffalo_l"
TARGET_DIR="$HOME/.insightface/models/$MODEL_NAME"
ZIP_FILE="$HOME/.insightface/models/$MODEL_NAME.zip"
DOWNLOAD_URL="https://github.com/deepinsight/insightface/releases/download/v0.7/buffalo_l.zip"

echo "=== SafeGuard AI: InsightFace Model Downloader ==="
echo "Target directory: $TARGET_DIR"

if [ -d "$TARGET_DIR" ] && [ -f "$TARGET_DIR/det_10g.onnx" ]; then
    echo "✓ Model '$MODEL_NAME' already exists and is ready."
    exit 0
fi

mkdir -p "$HOME/.insightface/models"
echo "Downloading $MODEL_NAME (~300 MB) with progress..."
curl -L --progress-bar "$DOWNLOAD_URL" -o "$ZIP_FILE"

echo "Extracting model files to $TARGET_DIR..."
mkdir -p "$TARGET_DIR"
unzip -o "$ZIP_FILE" -d "$TARGET_DIR"
rm -f "$ZIP_FILE"

echo "✓ Download and setup complete! Files in $TARGET_DIR:"
ls -lh "$TARGET_DIR"

