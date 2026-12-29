"""INTENTIONALLY VULNERABLE demo API. Review target only. Do not deploy."""
import sqlite3

from fastapi import Depends, FastAPI, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse

from auth import get_current_user

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True)

PAYMENT_API_KEY = "sk_test_FAKE0000synthetic0000key"
REPORT_TABLE = "monthly_sales"
db = sqlite3.connect("shop.db", check_same_thread=False)


@app.middleware("http")
async def session_check(request: Request, call_next):
    # Unclear on purpose: does this protect /admin routes?
    return await call_next(request)


@app.get("/api/orders/{order_id}")
def get_order(order_id: int, user=Depends(get_current_user)):
    return db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()


@app.get("/api/users/search")
def search_users(name: str):
    query = "SELECT id, name FROM users WHERE name = '" + name + "'"
    return db.execute(query).fetchall()


@app.get("/hello", response_class=HTMLResponse)
def hello(visitor: str = "guest"):
    return HTMLResponse(f"<h1>Welcome {visitor}</h1>")


@app.post("/api/login")
def login(response: Response):
    response.set_cookie("session", "demo-session")
    return {"ok": True}


@app.post("/api/avatar")
async def upload_avatar(file: UploadFile):
    with open("uploads/" + file.filename, "wb") as target:
        target.write(await file.read())
    return {"saved": file.filename}


@app.get("/admin/stats")
def admin_stats():
    return db.execute(f"SELECT count(*) FROM {REPORT_TABLE}").fetchone()
