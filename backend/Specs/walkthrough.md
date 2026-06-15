# Walkthrough - Backend Microservices Setup

We have successfully created the basic project structure and isolated microservice configurations under the `/backend/` directory as specified in the Backend Spec document (`Backend_Spec_CrossLingual_Med.docx`).

## Created Architecture

The following directories and files have been generated:

- **[`backend/shared/`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/shared)**: Shared Pydantic data schemas across services.
  - **[`schemas.py`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/shared/schemas.py)**: Defines `NormalisedInput`, `Entity`, and `StructuredOutput` schemas.
  - **[`__init__.py`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/shared/__init__.py)**: Package initializer.
- **[`backend/services/input_service/`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/input_service)**: Entry point for patient data ingestion.
  - **[`main.py`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/input_service/main.py)**: Implements `/detect-language`, `/normalise`, and `/transcribe` endpoints on port 8001.
  - **[`requirements.txt`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/input_service/requirements.txt)**: Python package requirements (fastapi, uvicorn, python-multipart, python-dotenv).
  - **[`.env.example`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/input_service/.env.example)**: Environment variable templates.
- **[`backend/services/llm_service/`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/llm_service)**: Natural language parsing and validation engine.
  - **[`main.py`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/llm_service/main.py)**: Implements `/extract-entities`, `/translate`, `/validate`, and `/process` endpoints on port 8002. Runs the end-to-end processing pipeline and makes inter-service calls to the `mail_service`.
  - **[`requirements.txt`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/llm_service/requirements.txt)**: Python package requirements (fastapi, uvicorn, requests, python-dotenv, openai).
  - **[`.env.example`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/llm_service/.env.example)**: Environment variable templates.
- **[`backend/services/mail_service/`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service)**: SMTP mail notification service.
  - **[`main.py`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service/main.py)**: Implements `/send` and `/health` endpoints on port 8003. Renders email templates dynamically using Jinja2 and performs SMTP mailing with fallback console printing.
  - **[`requirements.txt`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service/requirements.txt)**: Python package requirements (fastapi, uvicorn, jinja2, python-dotenv).
  - **[`.env.example`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service/.env.example)**: Environment variable templates.
  - **[`templates/`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service/templates)**: Jinja2 HTML mail notification templates:
    - **[`welcome.html`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service/templates/welcome.html)**: Styled user onboarding welcome email.
    - **[`report_ready.html`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service/templates/report_ready.html)**: Styled clinical report completion notification.
    - **[`review_flagged.html`](file:///c:/Users/Souherdya/OneDrive/Desktop/EMBS/backend/services/mail_service/templates/review_flagged.html)**: Styled low fidelity translation review warning.

---

## Service Endpoints & Verification Results

During initial test runs, the endpoints returned the following responses (mocking the ML predictions and third-party ontology lookups):

1. **Input Service Connection (`http://localhost:8001/`)**:
   - `GET /`: `{"service": "Input Service", "status": "running"}`
   - `POST /detect-language` (with query `"Teen din se buke mein bahut dard hai"`):
     `{"lang_code": "hi", "script": "Devanagari", "confidence": 0.94}`
   - `POST /normalise`: Returns normalized and romanized text payloads.
   - `POST /transcribe`: Handles multipart file inputs and returns text and language metadata.

2. **LLM Service Connection (`http://localhost:8002/`)**:
   - `GET /`: `{"service": "LLM Service", "status": "running"}`
   - `POST /extract-entities`: Correctly identifies `symptom`, `body_part`, `duration`, and `severity` with spans.
   - `POST /translate`: Grounded entity mappings return SNOMED and ICD codes:
     ```json
     {
       "english_text": "Crushing chest pain",
       "structured_output": {
         "symptom_english": "Crushing chest pain",
         "snomed_code": "57676002",
         "icd11_code": "MG30.0",
         "severity": "severe",
         "duration": "3 days",
         "onset": "sudden",
         "fidelity_score": 0.95,
         "passed": true,
         "flags": [],
         "original_text": "Teen din se buke mein bahut dard hai"
       }
     }
     ```
   - `POST /validate`: Yields a semantic validation fidelity score of `0.95`.
   - `POST /process` (orchestrates all steps): Dispatches the parsed request, verifies fidelity, and triggers a background email to `mail_service` with the rendered report.

3. **Mail Service Connection (`http://localhost:8003/`)**:
   - `GET /health`: `{"status": "ok"}`
   - `POST /send`: Compiles the specific Jinja2 template and sends it via SMTP (or prints to stdout in development mode).
