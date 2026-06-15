import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
# pyrefly: ignore [missing-import]
from jinja2 import Environment, FileSystemLoader, select_autoescape
# pyrefly: ignore [missing-import]
from dotenv import load_dotenv

# Load env file if it exists
load_dotenv()

app = FastAPI(
    title="Mail Service",
    description="SMTP mail notification microservice using Jinja2 templates",
    version="0.1",
)

# Set up templates directory path
TEMPLATES_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "templates"))
jinja_env = Environment(
    loader=FileSystemLoader(TEMPLATES_DIR),
    autoescape=select_autoescape(['html', 'xml'])
)

class SendMailRequest(BaseModel):
    to: str
    subject: str
    template_id: str
    context: dict

class SendMailResponse(BaseModel):
    status: str
    message_id: str

@app.get("/")
def health():
    return {"status": "Mail service"}

@app.post("/send", response_model=SendMailResponse)
def send_mail(request: SendMailRequest):
    # 1. Resolve template file
    template_filename = f"{request.template_id}.html"
    try:
        template = jinja_env.get_template(template_filename)
    except Exception as e:
        raise HTTPException(
            status_code=400, 
            detail=f"Template '{request.template_id}' not found. Error: {str(e)}"
        )
        
    # 2. Render template with context
    try:
        html_content = template.render(**request.context)
    except Exception as e:
        raise HTTPException(
            status_code=422,
            detail=f"Failed to render template. Context keys might be missing. Error: {str(e)}"
        )
        
    # 3. Retrieve SMTP environment variables
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = os.getenv("SMTP_PORT")
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")
    
    # 4. Attempt SMTP dispatch (with local mock fallback)
    # If variables are missing or use default example values, we run in DEV Mock mode.
    is_configured = (
        smtp_host and smtp_host != "smtp.gmail.com" and
        smtp_user and smtp_user != "your@email.com" and
        smtp_pass and smtp_pass != "your-app-password-here"
    )
    
    message_id = f"msg_{os.urandom(8).hex()}"
    
    if not is_configured:
        print("\n=== [SMTP MOCK NOTIFICATION] ===")
        print(f"To: {request.to}")
        print(f"Subject: {request.subject}")
        print(f"Template: {request.template_id}")
        print("--- Rendered HTML Output ---")
        print(html_content)
        print("=================================\n")
        return SendMailResponse(
            status="mock_sent",
            message_id=message_id
        )
        
    # Standard SMTP Dispatch
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = request.subject
        msg['From'] = smtp_user
        msg['To'] = request.to
        
        part_html = MIMEText(html_content, 'html')
        msg.attach(part_html)
        
        # Connect to SMTP server (using TLS)
        server = smtplib.SMTP(smtp_host, int(smtp_port))
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.sendmail(smtp_user, request.to, msg.as_string())
        server.quit()
        
        return SendMailResponse(
            status="sent",
            message_id=message_id
        )
    except Exception as e:
        # Gracefully handle connection error by printing details and returning failure/fallback
        print(f"SMTP Delivery Exception: {e}")
        print("Falling back to console logger output.")
        print("\n=== [SMTP FALLBACK NOTIFICATION] ===")
        print(f"To: {request.to}")
        print(f"Subject: {request.subject}")
        print("=====================================\n")
        
        return SendMailResponse(
            status="fallback_printed",
            message_id=message_id
        )

if __name__ == "__main__":
    
    # pyrefly: ignore [missing-import]
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8003, reload=True)
