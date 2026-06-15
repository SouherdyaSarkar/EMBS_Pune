import os
import sys
import requests
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

# Add the parent folder of 'shared' to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

try:
    from shared.schemas import NormalisedInput, Entity, StructuredOutput
except ImportError:
    # Fallback in case path resolution is running in a different context
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
    from shared.schemas import NormalisedInput, Entity, StructuredOutput

app = FastAPI(
    title="LLM Service",
    description="Medical NER, translation, guardrails, and validation service",
    version="0.1",
)

# Configuration for mail service
MAIL_SERVICE_URL = os.getenv("MAIL_SERVICE_URL", "http://localhost:8003")

class EntityExtractionRequest(BaseModel):
    text: str
    lang_code: str

class ExtractedEntity(BaseModel):
    type: str  # symptom | body_part | severity | duration | onset
    value: str
    span: List[int]

class EntityExtractionResponse(BaseModel):
    entities: List[ExtractedEntity]

class TranslationRequest(BaseModel):
    text: str
    entities: List[Entity]
    lang_code: str

class TranslationResponse(BaseModel):
    english_text: str
    structured_output: StructuredOutput

class ValidationRequest(BaseModel):
    original: str
    translated: str
    entities: List[Entity]

class ValidationResponse(BaseModel):
    fidelity_score: float
    flags: List[str]
    passed: bool

class ProcessRequest(BaseModel):
    text: str
    lang_code: str

@app.get("/")
def read_root():
    return {"service": "LLM Service", "status": "running"}

@app.post("/extract-entities", response_model=EntityExtractionResponse)
def extract_entities(request: EntityExtractionRequest):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Empty text input")
    
    text_lower = request.text.lower()
    entities = []
    
    # Mock NER based on specimen input
    if "buke" in text_lower or "chest" in text_lower:
        entities.append(ExtractedEntity(type="body_part", value="buke", span=[17, 21]))
    if "dard" in text_lower or "pain" in text_lower:
        entities.append(ExtractedEntity(type="symptom", value="dard", span=[28, 32]))
    if "teen din" in text_lower or "3 days" in text_lower or "three days" in text_lower:
        entities.append(ExtractedEntity(type="duration", value="teen din", span=[0, 8]))
    if "bahut" in text_lower or "severe" in text_lower:
        entities.append(ExtractedEntity(type="severity", value="bahut", span=[22, 27]))
        
    return EntityExtractionResponse(entities=entities)

@app.post("/translate", response_model=TranslationResponse)
def translate(request: TranslationRequest):
    # Mock Translation and Ontology grounding
    # Standard translation is to English.
    # In production, this would use BioMistral / GPT-4o, and ICD-11 / SNOMED-CT lookup.
    
    # Example Hindi phrase from spec
    is_spec_example = "teen din" in request.text.lower() and "dard" in request.text.lower()
    
    symptom_english = "Crushing chest pain" if is_spec_example else "Mild symptom"
    snomed_code = "57676002" if is_spec_example else "Unknown"
    icd11_code = "MG30.0" if is_spec_example else "Unknown"
    severity = "severe" if is_spec_example else "mild"
    duration = "3 days" if is_spec_example else "1 day"
    onset = "sudden" if is_spec_example else "gradual"
    
    # Generate structured output with temporary fidelity variables (to be updated by /validate)
    structured = StructuredOutput(
        symptom_english=symptom_english,
        snomed_code=snomed_code,
        icd11_code=icd11_code,
        severity=severity,
        duration=duration,
        onset=onset,
        fidelity_score=0.95,
        passed=True,
        flags=[],
        original_text=request.text
    )
    
    return TranslationResponse(
        english_text=symptom_english,
        structured_output=structured
    )

@app.post("/validate", response_model=ValidationResponse)
def validate(request: ValidationRequest):
    # Mock Guardrails and cross-validation (severity check, semantic similarity, back-translation)
    # We will simulate validation score based on presence of key entities
    has_pain = any(e.type == "symptom" for e in request.entities)
    has_body_part = any(e.type == "body_part" for e in request.entities)
    
    fidelity_score = 0.95
    flags = []
    
    if not has_pain:
        fidelity_score -= 0.15
        flags.append("Missing core symptom entity in output")
    if not has_body_part:
        fidelity_score -= 0.15
        flags.append("Missing anatomical structure entity in output")
        
    passed = fidelity_score >= 0.85
    
    return ValidationResponse(
        fidelity_score=round(fidelity_score, 2),
        flags=flags,
        passed=passed
    )

@app.post("/process", response_model=StructuredOutput)
def process(request: ProcessRequest):
    # End-to-end extraction, translation, validation, and notification pipeline
    
    # 1. Extract Entities
    ner_res = extract_entities(EntityExtractionRequest(text=request.text, lang_code=request.lang_code))
    
    # Convert ExtractedEntity list to Entity list for translation
    entities = [Entity(type=e.type, value=e.value) for e in ner_res.entities]
    
    # 2. Translate
    trans_res = translate(TranslationRequest(text=request.text, entities=entities, lang_code=request.lang_code))
    structured = trans_res.structured_output
    
    # 3. Validate
    val_res = validate(ValidationRequest(
        original=request.text,
        translated=trans_res.english_text,
        entities=entities
    ))
    
    # Update StructuredOutput with validation results
    structured.fidelity_score = val_res.fidelity_score
    structured.flags = val_res.flags
    structured.passed = val_res.passed
    
    # 4. Trigger mail_service notification based on result
    # We run this in a try/except block so LLM Service doesn't fail if mail_service is down.
    try:
        mail_payload = {
            "to": "doctor@hospital.org",
            "subject": f"Medical Report Status: {'Passed' if structured.passed else 'Review Flagged'}",
            "template_id": "report_ready" if structured.passed else "review_flagged",
            "context": {
                "patient_id": "PT-9403",
                "symptom_english": structured.symptom_english,
                "fidelity_score": str(structured.fidelity_score),
                "flags": structured.flags,
                "original_text": structured.original_text
            }
        }
        requests.post(f"{MAIL_SERVICE_URL}/send", json=mail_payload, timeout=2.0)
    except Exception as e:
        print(f"Warning: Failed to send notification to mail_service: {e}")
        
    return structured

if __name__ == "__main__":
    
    # pyrefly: ignore [missing-import]
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8002, reload=True)
