#!/usr/bin/env bash
# FoodBridge AI - Clean Submission Packaging Script (Bash)
# Generates a submission ZIP archive excluding build outputs, dependencies, binaries, and secrets.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
OUTPUT_FILE="${1:-FoodBridge-AI-Clean-Submission.zip}"
OUTPUT_PATH="$ROOT_DIR/$OUTPUT_FILE"

echo "Packaging FoodBridge AI from: $ROOT_DIR"

if [ -f "$OUTPUT_PATH" ]; then
    echo "Removing existing archive: $OUTPUT_PATH"
    rm -f "$OUTPUT_PATH"
fi

cd "$ROOT_DIR"

zip -r "$OUTPUT_PATH" . \
    -x "*.git*" \
    -x "*node_modules*" \
    -x "*target*" \
    -x "*dist*" \
    -x "*build*" \
    -x "*out*" \
    -x "*mysql_data*" \
    -x "*mongo_data*" \
    -x "*.idea*" \
    -x "*.vscode*" \
    -x "*logs*" \
    -x "*.log" \
    -x "*.env" \
    -x "*.env.local" \
    -x "*.jar" \
    -x "*.war" \
    -x "*.class" \
    -x "*.zip" \
    -x "*.tar.gz"

echo "Package created at: $OUTPUT_PATH"
