"""
MindGrow — Vision CNN Pipeline (YOLOv8 + MobileNetV2)
"""

import io
from typing import Dict, Any, List
from PIL import Image
try:
    import torch
except Exception:
    torch = None
from loguru import logger
from schemas import ExtractedTraits

# We will mock the heavy YOLO/PyTorch inference for now so it runs smoothly
# without requiring heavy models to be downloaded, returning simulated data.

async def analyse_image(image_bytes: bytes) -> Dict[str, Any]:
    """
    Takes an image, runs object detection (YOLO) and trait extraction (MobileNet).
    Returns {"detected_objects": [...], "traits": ExtractedTraits(...)}
    """
    logger.info("Running CNN analysis on image frame...")
    # Load image just to verify it's valid
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    
    # Mocking YOLOv8 object detection
    detected_objects = [
        {"class": "block", "confidence": 0.95, "box": [10, 10, 50, 50]},
        {"class": "structure", "confidence": 0.88, "box": [10, 60, 50, 100]}
    ]

    # Mocking MobileNetV2 trait extraction
    traits = ExtractedTraits(
        primary_colors=["blue", "red"],
        complexity_score=0.75,
        structural_integrity="stable",
        stability_score=0.82,
        theme="creative build"
    )

    return {
        "detected_objects": detected_objects,
        "traits": traits
    }
