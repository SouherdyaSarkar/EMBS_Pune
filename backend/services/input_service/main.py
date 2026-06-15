import os
import sys
from fastapi import FastAPI, File, UploadFile, HTTPException
from pydantic import BaseModel
# Add the parent folder of 'shared' to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

try:
    from shared.schemas import NormalisedInput
except ImportError:
    # Fallback in case path resolution is running in a different context
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
    from shared.schemas import NormalisedInput

app = FastAPI(
    title="Input Service",
    description="Language detection, normalisation, and transcription service",
    version="0.1",
)

class LanguageDetectionRequest(BaseModel):
    text: str

class LanguageDetectionResponse(BaseModel):
    lang_code: str
    script: str
    confidence: float

class NormalisationResponse(BaseModel):
    normalised_text: str
    romanised_text: str

class TranscriptionResponse(BaseModel):
    text: str
    lang_code: str

@app.get("/")
def read_root():
    return {"service": "Input Service", "status": "running"}

@app.post("/detect-language", response_model=LanguageDetectionResponse)
def detect_language(request: LanguageDetectionRequest):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Empty text input")
    
    # Mock language detection logic
    text_lower = request.text.lower()
    if any(word in text_lower for word in ["dard", "buke", "bimar", "hai", "teen", "din", "se"]):
        return LanguageDetectionResponse(
            lang_code="hi",
            script="Devanagari",
            confidence=0.94
        )
    elif any(word in text_lower for word in ["pain", "chest", "sick", "doctor", "days"]):
        return LanguageDetectionResponse(
            lang_code="en",
            script="Latin",
            confidence=0.99
        )
    else:
        # Default mock fallback
        return LanguageDetectionResponse(
            lang_code="en",
            script="Latin",
            confidence=0.85
        )

@app.post("/normalise", response_model=NormalisationResponse)
def normalise(request: NormalisedInput):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Empty text input")
    
    # Mock normalisation logic (replaces multiple spaces, normalises casing, mimics IndicXlit)
    clean_text = " ".join(request.text.strip().split())
    
    # Simple transliteration mock if language is Hindi
    if request.lang_code == "hi":
        # If it's written in latin script, we provide a mock native script as normalized or keep it clean
        romanised = clean_text
    else:
        romanised = clean_text

    return NormalisationResponse(
        normalised_text=clean_text,
        romanised_text=romanised
    )

@app.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe(file: UploadFile = File(...)):
    # Verify file content type is audio
    if not file.filename:
         raise HTTPException(status_code=400, detail="No file uploaded")
         
    # Mock transcription logic
    # In real Whisper scenario, we would save the file, call whisper.load_model, and transcribe.
    # Here we mock it by returning a standard audio transcription.
    return TranscriptionResponse(
        text="Teen din se buke mein bahut dard hai",
        lang_code="hi"
    )

if __name__ == "__main__":
    # pyrefly: ignore [missing-import]
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
    