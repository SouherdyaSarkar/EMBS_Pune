from pydantic import BaseModel
from typing import List, Optional

class NormalisedInput(BaseModel):
    text: str
    lang_code: str

class Entity(BaseModel):
    type: str   # symptom | body_part | severity | duration | onset
    value: str

class StructuredOutput(BaseModel):
    symptom_english: str
    snomed_code: Optional[str] = None
    icd11_code: Optional[str] = None
    severity: Optional[str] = None
    duration: Optional[str] = None
    onset: Optional[str] = None
    fidelity_score: float
    passed: bool
    flags: List[str]
    original_text: str
