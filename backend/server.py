"""AINTRIX Global — FastAPI backend with PostgreSQL
Handles: JWT auth, contacts, careers, internships, investor leads,
news CMS, research posts, and admin dashboard APIs.
"""
from dotenv import load_dotenv
load_dotenv()

import os
import re
import io
import uuid
import asyncio
import sqlite3
import bcrypt
import jwt as pyjwt
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from urllib.parse import quote
import json

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr, Field
import asyncpg

from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor, white, black
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.pdfgen import canvas as pdfcanvas

# -----------------------------------------------------------------------------
# Config
# -----------------------------------------------------------------------------
DATABASE_URL = os.environ.get("DATABASE_URL", "")
JWT_SECRET = os.environ.get("JWT_SECRET", "aintrix-dev-secret-key-change-in-production-2026")
JWT_ALG = "HS256"
ACCESS_TTL_MIN = 60 * 24  # 24h
LOCAL_SQLITE_PATH = os.path.join(os.path.dirname(__file__), "local.db")

# Database state
db_pool: Optional[asyncpg.Pool] = None
sqlite_conn: Optional[sqlite3.Connection] = None
sqlite_lock = asyncio.Lock()


def _normalize_postgres_url(url: str) -> str:
    """URL-encode unescaped special characters (like '@') in the password portion."""
    if not url or "://" not in url or "@" not in url:
        return url
    scheme, rest = url.split("://", 1)
    userinfo, hostpart = rest.rsplit("@", 1)
    if ":" in userinfo:
        user, password = userinfo.split(":", 1)
        # Only quote if password appears unescaped (contains raw '@' or '!' etc. without '%')
        if "@" in password or ("%" not in password and any(c in password for c in "!#$&'()*+,/:;=?@[]")):
            password = quote(password, safe="")
        userinfo = f"{user}:{password}"
    return f"{scheme}://{userinfo}@{hostpart}"


class SQLiteAdapter:
    """Asyncpg-compatible wrapper over sqlite3 for seamless local development."""

    def __init__(self, conn: sqlite3.Connection, lock: asyncio.Lock):
        self._conn = conn
        self._lock = lock

    @staticmethod
    def _prepare(query: str, args: tuple):
        ordered_args = []

        def _repl(match):
            idx = int(match.group(1)) - 1
            val = args[idx]
            if isinstance(val, datetime):
                val = val.isoformat()
            elif isinstance(val, bool):
                val = int(val)
            ordered_args.append(val)
            return "?"

        sql = re.sub(r"\$(\d+)", _repl, query)
        return sql, tuple(ordered_args)

    async def fetch(self, query: str, *args):
        sql, params = self._prepare(query, args)
        async with self._lock:
            cur = self._conn.execute(sql, params)
            rows = cur.fetchall()
            if sql.lstrip().upper().startswith(("INSERT", "UPDATE", "DELETE")):
                self._conn.commit()
            return rows

    async def fetchrow(self, query: str, *args):
        sql, params = self._prepare(query, args)
        async with self._lock:
            cur = self._conn.execute(sql, params)
            row = cur.fetchone()
            if sql.lstrip().upper().startswith(("INSERT", "UPDATE", "DELETE")):
                self._conn.commit()
            return row

    async def fetchval(self, query: str, *args):
        row = await self.fetchrow(query, *args)
        if row is None:
            return None
        return row[0]

    async def execute(self, query: str, *args):
        sql, params = self._prepare(query, args)
        async with self._lock:
            cur = self._conn.execute(sql, params)
            self._conn.commit()
            return cur.rowcount


def _init_local_sqlite(path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            name TEXT,
            role TEXT NOT NULL DEFAULT 'user',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS articles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            slug TEXT UNIQUE NOT NULL,
            category TEXT NOT NULL,
            excerpt TEXT NOT NULL,
            body TEXT NOT NULL,
            cover_image TEXT,
            author TEXT DEFAULT 'AINTRIX Editorial',
            published INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            published_at TEXT
        );
        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            department TEXT NOT NULL,
            location TEXT NOT NULL,
            type TEXT NOT NULL,
            description TEXT NOT NULL,
            requirements TEXT DEFAULT '[]',
            published INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS research (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            domain TEXT NOT NULL,
            summary TEXT NOT NULL,
            body TEXT NOT NULL,
            cover_image TEXT,
            published INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            company TEXT,
            subject TEXT,
            message TEXT NOT NULL,
            status TEXT DEFAULT 'new',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS investor_leads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            company TEXT,
            role TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS internships (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            university TEXT NOT NULL,
            program TEXT NOT NULL,
            year TEXT NOT NULL,
            interest TEXT NOT NULL,
            portfolio TEXT,
            cover TEXT NOT NULL,
            resume_url TEXT,
            status TEXT DEFAULT 'new',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS career_applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            position TEXT NOT NULL,
            location TEXT,
            experience_years TEXT,
            linkedin TEXT,
            cover TEXT NOT NULL,
            resume_url TEXT,
            status TEXT DEFAULT 'new',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        """
    )

    admin_email = os.environ.get("ADMIN_EMAIL", "admin@aintrix.com").lower().strip()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Aintrix@111!")
    pw_hash = bcrypt.hashpw(admin_password.encode(), bcrypt.gensalt()).decode()
    existing_admin = conn.execute("SELECT id, password_hash FROM users WHERE email = ?", (admin_email,)).fetchone()
    if existing_admin is None:
        conn.execute(
            "INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)",
            (admin_email, pw_hash, "AINTRIX Admin", "admin"),
        )
    elif not bcrypt.checkpw(admin_password.encode(), existing_admin["password_hash"].encode()):
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE email = ?",
            (pw_hash, admin_email),
        )

    # Seed demo content from seed.sql if empty
    if conn.execute("SELECT COUNT(*) FROM jobs").fetchone()[0] == 0:
        demo_jobs = [
            ("Senior AI Research Engineer", "Artificial Intelligence", "Remote / Bangalore", "Full-time",
             "Lead applied research in foundation models, agentic systems, and multimodal reasoning across the AINTRIX AI division.",
             json.dumps(["PhD or MS in ML / CS with 5+ years applied research", "Deep understanding of transformer architectures", "Publications at NeurIPS / ICML / ICLR preferred", "Fluent in PyTorch, JAX, or equivalent"])),
            ("Semiconductor Design Engineer", "Semiconductor Technology", "Bangalore", "Full-time",
             "Drive RTL to GDSII flow for AINTRIX proprietary silicon. Own architecture through tape-out.",
             json.dumps(["Bachelors / Masters in ECE / VLSI", "6+ years RTL design, DFT, synthesis", "Experience with 7nm / 5nm nodes advantageous"])),
            ("Creative Director — RYZE", "Creative Infrastructure", "Mumbai / Remote", "Full-time",
             "Lead brand and creative direction across RYZE's client and internal portfolios. Editorial-first, media-native, technology-fluent.",
             json.dumps(["10+ years brand and design leadership", "Portfolio spanning identity, motion, and product", "Comfortable in ambiguity, obsessive about craft"])),
            ("Robotics Systems Engineer", "Robotics & Automation", "Chennai", "Full-time",
             "Architect autonomous perception and manipulation stacks for AINTRIX robotics platforms.",
             json.dumps(["MS in Robotics / Mechatronics", "ROS2, C++, and perception fluency", "SLAM, sensor fusion, real-time systems"])),
            ("Full-Stack Engineer", "Information Technology", "Remote", "Full-time",
             "Build customer-facing platforms across AINTRIX's IT and creative properties.",
             json.dumps(["4+ years React / Node / Python", "Systems thinking, product intuition", "Bias for shipping"])),
        ]
        conn.executemany(
            "INSERT INTO jobs (title, department, location, type, description, requirements, published) VALUES (?, ?, ?, ?, ?, ?, 1)",
            demo_jobs,
        )

    if conn.execute("SELECT COUNT(*) FROM articles").fetchone()[0] == 0:
        now_iso = datetime.now(timezone.utc).isoformat()
        demo_articles = [
            ("The AINTRIX Manifesto — Building the Century of Compound Innovation",
             "aintrix-manifesto-century-of-compound-innovation", "Editorial",
             "A future engineered across disciplines. Our commitment to a multi-sector, research-first company.",
             "AINTRIX Global was formed from a simple premise: the next century of technology will not belong to specialists. It will belong to the organizations that can move fluidly between silicon and cinema, between models and matter.",
             "https://images.unsplash.com/photo-1698429894841-64b7d0396aa7?crop=entropy&cs=srgb&fm=jpg&q=85",
             "AINTRIX Editorial", 1, now_iso),
            ("RYZE Establishes Creative Infrastructure Division",
             "ryze-establishes-creative-infrastructure-division", "Announcements",
             "RYZE launches as AINTRIX's dedicated brand, media, and digital ecosystem partner for long-term growth.",
             "RYZE — established in 2024 — now sits at the intersection of technology, design, and media. Its role: shape brand narratives with the same rigor we apply to engineering.",
             "https://images.pexels.com/photos/13978499/pexels-photo-13978499.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
             "AINTRIX Newsroom", 1, now_iso),
            ("Semiconductor Research: Progress Toward AINTRIX Silicon",
             "semiconductor-research-progress-aintrix-silicon", "Research",
             "A quiet update on our multi-year silicon program — from architecture to first tape-out plans.",
             "Since our patent work in 2022, AINTRIX has quietly built a semiconductor research group pursuing domain-specific accelerators purpose-built for our AI and robotics stacks.",
             "https://images.unsplash.com/photo-1561972465-05c968dc2c91?crop=entropy&cs=srgb&fm=jpg&q=85",
             "AINTRIX Research", 1, now_iso),
        ]
        conn.executemany(
            "INSERT INTO articles (title, slug, category, excerpt, body, cover_image, author, published, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            demo_articles,
        )

    if conn.execute("SELECT COUNT(*) FROM research").fetchone()[0] == 0:
        demo_research = [
            ("Real-Time Spatial Perception for Autonomous Manipulation", "Robotics & Automation",
             "Low-latency perception-to-action loops using multi-view stereo and contact-rich policy learning.",
             "Architecture research on low-latency perception-to-action loops using multi-view stereo, contact-rich policy learning, and cost-optimized actuation.",
             "https://images.pexels.com/photos/29054365/pexels-photo-29054365.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"),
            ("Custom Silicon for Edge Inference", "Semiconductor Technology",
             "Sparse-attention accelerators targeting sub-watt edge inference for robotics and IoT.",
             "Architecture research on quantized sparse-attention silicon with programmable dataflow — targeting AINTRIX robotics and industrial IoT.",
             "https://images.unsplash.com/photo-1561972465-05c968dc2c91?crop=entropy&cs=srgb&fm=jpg&q=85"),
            ("Sustainable Food Systems Pilot", "Food Systems",
             "Vertical, closed-loop cultivation with computer-vision quality control.",
             "A pilot program combining vertical farming, ML-driven yield forecasting, and closed-loop nutrient systems — designed to be replicable across urban centers.",
             "https://images.unsplash.com/photo-1780273035805-9c3f782af91a?crop=entropy&cs=srgb&fm=jpg&q=85"),
        ]
        conn.executemany(
            "INSERT INTO research (title, domain, summary, body, cover_image, published) VALUES (?, ?, ?, ?, ?, 1)",
            demo_research,
        )

    conn.commit()
    return conn


app = FastAPI(title="AINTRIX Global API", version="2.0.0")
api = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------------------------------------------------------
# Database helpers
# -----------------------------------------------------------------------------
async def get_db():
    """Get database connection from pool or local SQLite fallback"""
    if db_pool is not None:
        async with db_pool.acquire() as conn:
            yield conn
        return
    if sqlite_conn is not None:
        yield SQLiteAdapter(sqlite_conn, sqlite_lock)
        return
    raise HTTPException(status_code=500, detail="Database not initialized")

def serialize_record(record) -> dict:
    """Convert asyncpg.Record or sqlite3.Row to dict with proper serialization"""
    if not record:
        return {}
    result = dict(record)
    for key, value in result.items():
        if isinstance(value, datetime):
            result[key] = value.isoformat()
        elif key == "published" and isinstance(value, int):
            result[key] = bool(value)
        elif key == "requirements" and isinstance(value, str):
            try:
                parsed = json.loads(value)
                result[key] = parsed if isinstance(parsed, list) else []
            except Exception:
                result[key] = []
    return result

def serialize_records(records) -> List[dict]:
    """Convert list of Records to list of dicts"""
    return [serialize_record(r) for r in records]

# -----------------------------------------------------------------------------
# Auth helpers
# -----------------------------------------------------------------------------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)

def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_access_token(user_id: int, email: str) -> str:
    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": now_utc() + timedelta(minutes=ACCESS_TTL_MIN),
        "type": "access",
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

async def get_current_admin(request: Request, conn = Depends(get_db)) -> dict:
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await conn.fetchrow("SELECT * FROM users WHERE id = $1", int(payload["sub"]))
    if not user or user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    user_dict = serialize_record(user)
    user_dict.pop("password_hash", None)
    return user_dict

# -----------------------------------------------------------------------------
# Models
# -----------------------------------------------------------------------------
class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ContactIn(BaseModel):
    name: str
    email: EmailStr
    company: Optional[str] = ""
    subject: Optional[str] = ""
    message: str

class InvestorLeadIn(BaseModel):
    name: str
    email: EmailStr
    company: Optional[str] = ""
    role: Optional[str] = ""

class InternshipIn(BaseModel):
    full_name: str
    email: EmailStr
    phone: Optional[str] = ""
    university: str
    program: str
    year: str
    interest: str
    portfolio: Optional[str] = ""
    cover: str
    resume_url: Optional[str] = ""

class CareerApplicationIn(BaseModel):
    full_name: str
    email: EmailStr
    phone: Optional[str] = ""
    position: str
    location: Optional[str] = ""
    experience_years: Optional[str] = ""
    linkedin: Optional[str] = ""
    cover: str
    resume_url: Optional[str] = ""

class ArticleIn(BaseModel):
    title: str
    slug: str
    category: str
    excerpt: str
    body: str
    cover_image: Optional[str] = ""
    author: Optional[str] = "AINTRIX Editorial"
    published: bool = False

class ResearchPostIn(BaseModel):
    title: str
    domain: str
    summary: str
    body: str
    cover_image: Optional[str] = ""
    published: bool = True

class JobIn(BaseModel):
    title: str
    department: str
    location: str
    type: str
    description: str
    requirements: List[str] = []
    published: bool = True

# -----------------------------------------------------------------------------
# Startup & Shutdown
# -----------------------------------------------------------------------------
@app.on_event("startup")
async def on_startup():
    global db_pool, sqlite_conn
    use_sqlite = os.environ.get("USE_SQLITE", "").lower() in {"1", "true", "yes"}
    if not use_sqlite and DATABASE_URL.startswith(("postgres://", "postgresql://")):
        try:
            pg_url = _normalize_postgres_url(DATABASE_URL)
            db_pool = await asyncpg.create_pool(
                pg_url,
                min_size=1,
                max_size=10,
                command_timeout=60,
                timeout=8,
                statement_cache_size=0,
            )
            print("✓ PostgreSQL database pool created")
            return
        except Exception as exc:
            print(f"! PostgreSQL connection failed ({type(exc).__name__}: {exc}); falling back to local SQLite")

    sqlite_conn = _init_local_sqlite(LOCAL_SQLITE_PATH)
    print(f"✓ Local SQLite database ready at {LOCAL_SQLITE_PATH}")

@app.on_event("shutdown")
async def on_shutdown():
    global db_pool, sqlite_conn
    if db_pool:
        await db_pool.close()
        db_pool = None
        print("✓ Database pool closed")
    if sqlite_conn:
        sqlite_conn.close()
        sqlite_conn = None
        print("✓ Local SQLite database closed")

# -----------------------------------------------------------------------------
# Health
# -----------------------------------------------------------------------------
@api.get("/")
async def root():
    return {"status": "ok", "service": "AINTRIX Global API", "version": "2.0.0"}

@api.get("/health")
async def health(conn = Depends(get_db)):
    # Test DB connection
    await conn.fetchval("SELECT 1")
    mode = "postgres" if db_pool is not None else "sqlite"
    return {"ok": True, "ts": now_utc().isoformat(), "db": "connected", "engine": mode}

# -----------------------------------------------------------------------------
# Auth
# -----------------------------------------------------------------------------
@api.post("/auth/login")
async def login(payload: LoginIn, conn = Depends(get_db)):
    email = payload.email.lower().strip()
    user = await conn.fetchrow("SELECT * FROM users WHERE email = $1", email)
    
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")
    
    token = create_access_token(user["id"], user["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"]
        },
    }

@api.get("/auth/me")
async def me(admin=Depends(get_current_admin)):
    return admin

# -----------------------------------------------------------------------------
# Public — Contacts
# -----------------------------------------------------------------------------
@api.post("/contacts")
async def submit_contact(payload: ContactIn, conn = Depends(get_db)):
    result = await conn.fetchrow(
        """
        INSERT INTO contacts (name, email, company, subject, message, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
        """,
        payload.name,
        payload.email.lower().strip(),
        payload.company,
        payload.subject,
        payload.message,
        "new",
        now_utc()
    )
    return {"ok": True, "id": result["id"]}

# -----------------------------------------------------------------------------
# Public — Investor Leads + Deck download
# -----------------------------------------------------------------------------
@api.post("/investor-leads")
async def submit_investor_lead(payload: InvestorLeadIn, conn = Depends(get_db)):
    await conn.execute(
        """
        INSERT INTO investor_leads (name, email, company, role, created_at)
        VALUES ($1, $2, $3, $4, $5)
        """,
        payload.name,
        payload.email.lower().strip(),
        payload.company,
        payload.role,
        now_utc()
    )
    return {"ok": True, "download_url": "/api/investor-deck/download"}

def _build_deck_pdf() -> io.BytesIO:
    """Programmatically generate an editorial monochrome investor deck PDF."""
    buf = io.BytesIO()

    class DeckCanvas(pdfcanvas.Canvas):
        def showPage(self):
            self.setFillColor(HexColor("#000000"))
            self.rect(0, 0, letter[0], letter[1], fill=1, stroke=0)
            super().showPage()

    doc = SimpleDocTemplate(buf, pagesize=letter, leftMargin=0.75*inch, rightMargin=0.75*inch, topMargin=0.9*inch, bottomMargin=0.75*inch)
    styles = getSampleStyleSheet()
    cover = ParagraphStyle('cover', parent=styles['Title'], textColor=white, fontSize=42, leading=46, alignment=0)
    h1 = ParagraphStyle('h1', parent=styles['Heading1'], textColor=white, fontSize=22, leading=28, spaceAfter=12, alignment=0)
    body = ParagraphStyle('body', parent=styles['BodyText'], textColor=HexColor('#A6A6A6'), fontSize=11, leading=17, alignment=0)
    caption = ParagraphStyle('cap', parent=styles['BodyText'], textColor=HexColor('#666666'), fontSize=8, leading=12, alignment=0, spaceAfter=20)

    story = []
    story.append(Paragraph("AINTRIX", cover))
    story.append(Paragraph("GLOBAL PRIVATE LIMITED", ParagraphStyle('sub', parent=styles['Normal'], textColor=HexColor('#A6A6A6'), fontSize=11, leading=14, spaceAfter=40)))
    story.append(Spacer(1, 200))
    story.append(Paragraph("Engineering Tomorrow.", h1))
    story.append(Paragraph("Across Technology, Innovation &amp; Sustainable Growth.", h1))
    story.append(Spacer(1, 30))
    story.append(Paragraph("INVESTOR OVERVIEW · CONFIDENTIAL · 2026", caption))
    story.append(PageBreak())

    def page(title, paragraphs):
        story.append(Paragraph(title, h1))
        story.append(Spacer(1, 12))
        for p in paragraphs:
            story.append(Paragraph(p, body))
            story.append(Spacer(1, 8))
        story.append(PageBreak())

    page("Company at a Glance", [
        "AINTRIX Global Private Limited is a future-driven multi-sector organization building intelligent technologies, creative infrastructure, and sustainable businesses.",
        "We operate across eight industries: Artificial Intelligence, Information Technology, Creative Infrastructure (RYZE), Fashion &amp; Apparel, Semiconductor Technology, Robotics &amp; Automation, Logistics &amp; Trade, and Sustainable Food Systems.",
        "Founded on the premise that the next century of value creation will be compound — across disciplines, geographies, and time horizons.",
    ])

    page("Vision &amp; Mission", [
        "Vision — To be a globally scalable innovation company building the future across industries.",
        "Mission — Create long-term impact through technology, research, innovation, and responsible business development.",
        "Philosophy — Innovation without discipline cannot achieve sustainable success.",
    ])

    page("The Ecosystem", [
        "01 · Artificial Intelligence — Foundation models and applied research.",
        "02 · Information Technology — Enterprise platforms and infrastructure.",
        "03 · RYZE (Creative Infrastructure) — Brand, media, and digital ecosystems.",
        "04 · Fashion &amp; Apparel — Category-defining lifestyle brands.",
        "05 · Semiconductor Technology — Custom silicon for AI and edge workloads.",
        "06 · Robotics &amp; Automation — Perception, manipulation, autonomy.",
        "07 · Logistics &amp; Trade — Global movement and market access.",
        "08 · Sustainable Food Systems — Closed-loop cultivation and distribution.",
    ])

    page("Contact", [
        "For investor inquiries, please write to invest@aintrix.com.",
        "This document is confidential and intended only for the recipient.",
    ])

    doc.build(story, canvasmaker=DeckCanvas)
    buf.seek(0)
    return buf

@api.get("/investor-deck/download")
async def download_deck():
    buf = _build_deck_pdf()
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="AINTRIX_Investor_Deck.pdf"'},
    )

# -----------------------------------------------------------------------------
# Public — Careers
# -----------------------------------------------------------------------------
@api.get("/jobs")
async def list_jobs(conn = Depends(get_db)):
    jobs = await conn.fetch(
        "SELECT * FROM jobs WHERE published = true ORDER BY created_at DESC LIMIT 200"
    )
    return serialize_records(jobs)

@api.post("/career-applications")
async def submit_career(payload: CareerApplicationIn, conn = Depends(get_db)):
    result = await conn.fetchrow(
        """
        INSERT INTO career_applications 
        (full_name, email, phone, position, location, experience_years, linkedin, cover, resume_url, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id
        """,
        payload.full_name,
        payload.email.lower().strip(),
        payload.phone,
        payload.position,
        payload.location,
        payload.experience_years,
        payload.linkedin,
        payload.cover,
        payload.resume_url,
        "new",
        now_utc()
    )
    return {"ok": True, "id": result["id"]}

# -----------------------------------------------------------------------------
# Public — Internships
# -----------------------------------------------------------------------------
@api.post("/internships")
async def submit_internship(payload: InternshipIn, conn = Depends(get_db)):
    result = await conn.fetchrow(
        """
        INSERT INTO internships 
        (full_name, email, phone, university, program, year, interest, portfolio, cover, resume_url, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id
        """,
        payload.full_name,
        payload.email.lower().strip(),
        payload.phone,
        payload.university,
        payload.program,
        payload.year,
        payload.interest,
        payload.portfolio,
        payload.cover,
        payload.resume_url,
        "new",
        now_utc()
    )
    return {"ok": True, "id": result["id"]}

# -----------------------------------------------------------------------------
# Public — File upload (resumes)
# -----------------------------------------------------------------------------
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@api.post("/uploads/resume")
async def upload_resume(file: UploadFile = File(...)):
    ext = (file.filename or "").split(".")[-1].lower()
    if ext not in {"pdf", "doc", "docx"}:
        raise HTTPException(status_code=400, detail="Only PDF, DOC, DOCX allowed")
    fid = f"{uuid.uuid4().hex}.{ext}"
    path = os.path.join(UPLOAD_DIR, fid)
    with open(path, "wb") as f:
        f.write(await file.read())
    return {"ok": True, "url": f"/api/uploads/resume/{fid}", "filename": file.filename}

@api.get("/uploads/resume/{fid}")
async def get_resume(fid: str):
    path = os.path.join(UPLOAD_DIR, fid)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Not found")
    def iterfile():
        with open(path, "rb") as f:
            yield from f
    return StreamingResponse(iterfile(), media_type="application/octet-stream", headers={"Content-Disposition": f'attachment; filename="{fid}"'})

# -----------------------------------------------------------------------------
# Public — News & Research read
# -----------------------------------------------------------------------------
@api.get("/articles")
async def list_articles(category: Optional[str] = None, conn = Depends(get_db)):
    if category and category != "All":
        articles = await conn.fetch(
            "SELECT * FROM articles WHERE published = true AND category = $1 ORDER BY published_at DESC LIMIT 200",
            category
        )
    else:
        articles = await conn.fetch(
            "SELECT * FROM articles WHERE published = true ORDER BY published_at DESC LIMIT 200"
        )
    return serialize_records(articles)

@api.get("/articles/{slug}")
async def get_article(slug: str, conn = Depends(get_db)):
    article = await conn.fetchrow(
        "SELECT * FROM articles WHERE slug = $1 AND published = true",
        slug
    )
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return serialize_record(article)

@api.get("/research")
async def list_research(conn = Depends(get_db)):
    research = await conn.fetch(
        "SELECT * FROM research WHERE published = true ORDER BY created_at DESC LIMIT 200"
    )
    return serialize_records(research)

# -----------------------------------------------------------------------------
# Admin — dashboard read + write
# -----------------------------------------------------------------------------
@api.get("/admin/stats")
async def admin_stats(admin=Depends(get_current_admin), conn = Depends(get_db)):
    stats = {}
    stats["contacts"] = await conn.fetchval("SELECT COUNT(*) FROM contacts")
    stats["investor_leads"] = await conn.fetchval("SELECT COUNT(*) FROM investor_leads")
    stats["career_applications"] = await conn.fetchval("SELECT COUNT(*) FROM career_applications")
    stats["internships"] = await conn.fetchval("SELECT COUNT(*) FROM internships")
    stats["articles"] = await conn.fetchval("SELECT COUNT(*) FROM articles")
    stats["jobs"] = await conn.fetchval("SELECT COUNT(*) FROM jobs")
    return stats

@api.get("/admin/contacts")
async def admin_contacts(admin=Depends(get_current_admin), conn = Depends(get_db)):
    contacts = await conn.fetch("SELECT * FROM contacts ORDER BY created_at DESC LIMIT 500")
    return serialize_records(contacts)

@api.get("/admin/investor-leads")
async def admin_investor_leads(admin=Depends(get_current_admin), conn = Depends(get_db)):
    leads = await conn.fetch("SELECT * FROM investor_leads ORDER BY created_at DESC LIMIT 500")
    return serialize_records(leads)

@api.get("/admin/career-applications")
async def admin_career_apps(admin=Depends(get_current_admin), conn = Depends(get_db)):
    apps = await conn.fetch("SELECT * FROM career_applications ORDER BY created_at DESC LIMIT 500")
    return serialize_records(apps)

@api.get("/admin/internships")
async def admin_internships(admin=Depends(get_current_admin), conn = Depends(get_db)):
    internships = await conn.fetch("SELECT * FROM internships ORDER BY created_at DESC LIMIT 500")
    return serialize_records(internships)

@api.get("/admin/articles")
async def admin_articles(admin=Depends(get_current_admin), conn = Depends(get_db)):
    articles = await conn.fetch("SELECT * FROM articles ORDER BY created_at DESC LIMIT 500")
    return serialize_records(articles)

@api.post("/admin/articles")
async def admin_create_article(payload: ArticleIn, admin=Depends(get_current_admin), conn = Depends(get_db)):
    # Check slug uniqueness
    existing = await conn.fetchval("SELECT id FROM articles WHERE slug = $1", payload.slug)
    if existing:
        raise HTTPException(status_code=400, detail="Slug already exists")
    
    published_at = now_utc() if payload.published else None
    
    result = await conn.fetchrow(
        """
        INSERT INTO articles (title, slug, category, excerpt, body, cover_image, author, published, created_at, published_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id
        """,
        payload.title,
        payload.slug,
        payload.category,
        payload.excerpt,
        payload.body,
        payload.cover_image,
        payload.author,
        payload.published,
        now_utc(),
        published_at
    )
    return {"ok": True, "id": result["id"]}

@api.put("/admin/articles/{article_id}")
async def admin_update_article(article_id: int, payload: ArticleIn, admin=Depends(get_current_admin), conn = Depends(get_db)):
    existing = await conn.fetchrow("SELECT * FROM articles WHERE id = $1", article_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Not found")
    
    published_at = existing["published_at"]
    if payload.published and not existing["published"]:
        published_at = now_utc()
    
    await conn.execute(
        """
        UPDATE articles 
        SET title = $1, slug = $2, category = $3, excerpt = $4, body = $5, 
            cover_image = $6, author = $7, published = $8, published_at = $9
        WHERE id = $10
        """,
        payload.title,
        payload.slug,
        payload.category,
        payload.excerpt,
        payload.body,
        payload.cover_image,
        payload.author,
        payload.published,
        published_at,
        article_id
    )
    return {"ok": True}

@api.delete("/admin/articles/{article_id}")
async def admin_delete_article(article_id: int, admin=Depends(get_current_admin), conn = Depends(get_db)):
    await conn.execute("DELETE FROM articles WHERE id = $1", article_id)
    return {"ok": True}

@api.get("/admin/jobs")
async def admin_jobs(admin=Depends(get_current_admin), conn = Depends(get_db)):
    jobs = await conn.fetch("SELECT * FROM jobs ORDER BY created_at DESC LIMIT 500")
    return serialize_records(jobs)

@api.post("/admin/jobs")
async def admin_create_job(payload: JobIn, admin=Depends(get_current_admin), conn = Depends(get_db)):
    result = await conn.fetchrow(
        """
        INSERT INTO jobs (title, department, location, type, description, requirements, published, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
        """,
        payload.title,
        payload.department,
        payload.location,
        payload.type,
        payload.description,
        json.dumps(payload.requirements),
        payload.published,
        now_utc()
    )
    return {"ok": True, "id": result["id"]}

@api.delete("/admin/jobs/{job_id}")
async def admin_delete_job(job_id: int, admin=Depends(get_current_admin), conn = Depends(get_db)):
    await conn.execute("DELETE FROM jobs WHERE id = $1", job_id)
    return {"ok": True}

# -----------------------------------------------------------------------------
# Mount API router
# -----------------------------------------------------------------------------
app.include_router(api)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
