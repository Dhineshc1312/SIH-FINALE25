import uvicorn
import httpx
import json
import traceback
import io
import re
import os
from datetime import datetime, timedelta
from fastapi import FastAPI, HTTPException, UploadFile, File, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, Dict, Any, List
from pypdf import PdfReader
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from jose import JWTError, jwt
from urllib.parse import urlparse

# ---------------------------------------------------------
# CONFIGURATION
# ---------------------------------------------------------

# ML Server URLs
PRIMARY_MODEL_URL = "https://qua-api-server.onrender.com/primary"
SECONDARY_MODEL_URL = "https://qua-api-server.onrender.com/biological"
TERTIARY_MODEL_URL = "https://qua-api-server.onrender.com/tertiary"

# ML Server URLs (AI Optimization)
PRIMARY_OPTIMIZE_URL = "https://qua-api-server.onrender.com/primary_optimize"
SECONDARY_OPTIMIZE_URL = "https://qua-api-server.onrender.com/biological_optimize"
TERTIARY_OPTIMIZE_URL = "https://qua-api-server.onrender.com/tertiary_optimize"

# External Sensor URL (The link you requested)
EXTERNAL_SENSOR_URL = "https://api-influent.onrender.com/influent"

# --- MONGODB CLOUD CONFIGURATION ---
MONGO_URL = "mongodb+srv://sih_waste_water-treatment:N7hXIMLBW2p8mGnV@wastewatertreatment.doh500m.mongodb.net/?appName=Wastewatertreatment"
DB_NAME = "wastewater_db"

# Security Configuration
SECRET_KEY = "CHANGE_THIS_TO_A_SUPER_SECRET_STRING"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 300

app = FastAPI(title="Wastewater Validation API", version="3.7.0")

# Setup MongoDB
client = None
db = None
users_collection = None
simulations_collection = None

@app.on_event("startup")
async def startup_db_client():
    global client, db, users_collection, simulations_collection
    try:
        print(f"🔌 Connecting to MongoDB...")
        client = AsyncIOMotorClient(MONGO_URL)
        db = client[DB_NAME]
        await client.admin.command('ping')
        print("✅ Successfully connected to MongoDB Atlas (Cloud)!")
        users_collection = db["users"]
        simulations_collection = db["simulations"]
    except Exception as e:
        print(f"❌ DATABASE CONNECTION FAILED: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    if client:
        client.close()

# Setup Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")
origins = [
    "http://localhost:3000",
    # "https://your-frontend.onrender.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------
# MODELS
# ---------------------------------------------------------

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class PrimaryInput(BaseModel):
    Q_in_mld: float = Field(15.0)
    temp_C: float = Field(25.0)
    pH: float = Field(7.2)
    TDS_in_mgL: float = Field(600.0)
    TSS_in_mgL: float = Field(250.0)
    BOD5_in_mgL: float = Field(180.0)
    COD_in_mgL: float = Field(350.0)
    oil_grease_in_mgL: float = Field(15.0)
    peak_factor: float = Field(2.5)
    screen_type: int = Field(1)
    bar_spacing_mm: float = Field(12.0)
    approach_velocity_ms: float = Field(0.8)
    screen_angle_deg: float = Field(60.0)
    open_area_fraction: float = Field(0.65)
    num_screens: int = Field(2)
    grit_type: int = Field(1)
    chamber_length_m: float = Field(12.0)
    chamber_width_m: float = Field(3.0)
    water_depth_m: float = Field(2.5)
    inlet_velocity_ms: float = Field(0.3)
    detention_time_s: float = Field(60.0)
    air_flow_m3h_per_m: float = Field(10.0)
    clarifier_type: int = Field(1)
    tank_surface_area_m2: float = Field(400.0)
    side_water_depth_m: float = Field(3.5)
    weir_length_m: float = Field(60.0)
    sludge_withdrawal_rate_m3h: float = Field(20.0)
    HRT_h: float = Field(2.5)
    surface_loading_rate_m3m2h: float = Field(1.5)
    weir_loading_m3mh: float = Field(10.0)
    recycle_ratio_pct: float = Field(15.0)
    air_release_pressure_bar: float = Field(5.0)
    saturator_retention_time_min: float = Field(2.0)
    coagulant_dose_mgL: float = Field(40.0)
    polymer_dose_mgL: float = Field(2.0)
    bubble_diameter_um: float = Field(60.0)

    # UI Helper fields
    turbidity_in_NTU: float = Field(45.0)
    nitrates_in_mgL: float = Field(12.0)
    hardness_in_mgL: float = Field(180.0)

class PrimaryInfluentOverride(BaseModel):
    pH: Optional[float] = None
    TDS: Optional[float] = None
    BOD: Optional[float] = None
    COD: Optional[float] = None
    turbidity: Optional[float] = None
    nitrates: Optional[float] = None
    hardness: Optional[float] = None

class SecondaryInput(BaseModel):
    Q_bio_mld: float = Field(15.0)
    temp_C: float = Field(25.0)
    pH: float = Field(7.2)
    TSS_in_bio_mgL: float = Field(150.0)
    BOD5_in_bio_mgL: float = Field(120.0)
    COD_in_bio_mgL: float = Field(250.0)
    NH4_in_mgL: float = Field(35.0)
    NO3_in_mgL: float = Field(1.0)
    MLSS_mgL: float = Field(3500.0)
    SRT_days: float = Field(10.0)
    aeration_rate_m3min: float = Field(50.0)
    DO_mgL: float = Field(2.5)
    HRT_AS_h: float = Field(6.0)
    F_M_ratio_kgkgd: float = Field(0.3)
    filter_depth_m: float = Field(2.0)
    air_flow_m3m2min: float = Field(1.5)
    HRT_bio_h: float = Field(4.0)
    biofilter_surface_area_m2: float = Field(200.0)

class TertiaryInput(BaseModel):
    Q_ter_mld: float = Field(15.0)
    temp_C: float = Field(25.0)
    pH_bulk: float = Field(7.0)
    TSS_after_bio_mgL: float = Field(15.0)
    turbidity_in_NTU: float = Field(5.0)
    BOD_in_ter_mgL: float = Field(10.0)
    COD_in_ter_mgL: float = Field(30.0)
    NH4_in_ter_mgL: float = Field(5.0)
    NO3_in_ter_mgL: float = Field(10.0)
    TP_in_ter_mgL: float = Field(2.0)
    Ecoli_in_CFU_100mL: float = Field(1000.0)
    micropollutant_in_ugL: float = Field(0.5)
    membrane_pore_size_um: float = Field(0.04)
    filtration_pressure_bar: float = Field(0.5)
    membrane_area_m2: float = Field(5000.0)
    flux_LMH: float = Field(25.0)
    DO_ter_mgL: float = Field(2.0)
    SRT_ter_days: float = Field(15.0)
    pH_ter: float = Field(7.0)
    carbon_dose_mgL: float = Field(20.0)
    mixing_speed_rpm: float = Field(60.0)
    anoxic_time_min: float = Field(30.0)
    coagulant_dose_mgL: float = Field(10.0)
    mixing_intensity_s_1: float = Field(100.0)
    UV_dose_mJcm2: float = Field(40.0)
    lamp_power_W: float = Field(200.0)
    UV_contact_time_s: float = Field(5.0)
    UVT_pct: float = Field(90.0)
    ozone_dose_mgL: float = Field(5.0)
    H2O2_mgL: float = Field(10.0)
    temp_AOP_C: float = Field(25.0)
    contact_time_AOP_min: float = Field(15.0)

class OptimizationRequest(BaseModel):
    current_config: Optional[Dict[str, Any]] = None
    mode: str = "balanced"
    n_samples: int = 80
    top_k: int = 3

class ValidationResponse(BaseModel):
    status: str
    data: Optional[Any] = None
    message: str
    db_id: Optional[str] = None

# ---------------------------------------------------------
# CORE LOGIC
# ---------------------------------------------------------

def verify_password(plain_password, hashed_password):
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except ValueError:
        return False

def get_password_hash(password):
    if len(password.encode('utf-8')) > 72:
        raise HTTPException(status_code=400, detail="Password is too long")
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta if expires_delta else timedelta(minutes=15))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not initialized")
    user = await users_collection.find_one({"username": username})
    if user is None:
        raise credentials_exception
    return user

async def save_to_db(stage: str, inputs: dict, outputs: dict, user_id: str):
    if simulations_collection is None:
        return None
    try:
        record = {
            "user_id": user_id,
            "stage": stage,
            "inputs": inputs,
            "outputs": outputs,
            "timestamp": datetime.utcnow()
        }
        result = await simulations_collection.insert_one(record)
        return str(result.inserted_id)
    except Exception as e:
        print(f"MongoDB Write Error: {e}")
        return None

async def call_ml_api(url: str, payload: dict, stage_name: str, user: dict) -> ValidationResponse:
    final_payload = {"request_json": payload}
    print(f"\n[DEBUG] Sending Validation to {url}...")

    try:
        async with httpx.AsyncClient(timeout=60.0, follow_redirects=True) as http_client:
            response = await http_client.post(url, json=final_payload)

            if response.status_code != 200:
                print(f"[ERROR] ML API Error: {response.text}")
                return ValidationResponse(status="error", message=f"ML API Error ({response.status_code})")

            result_data = response.json()
            db_id = await save_to_db(stage_name, payload, result_data, str(user["_id"]))

            return ValidationResponse(
                status="success",
                data=result_data,
                message="Validation successful",
                db_id=db_id
            )
    except Exception as e:
        print(f"[EXCEPTION] {e}")
        return ValidationResponse(status="error", message=str(e))

async def call_optimization_api(url: str, payload: dict) -> ValidationResponse:
    final_payload = {"request_json": payload}
    print(f"\n[DEBUG] Optimizing at {url}")

    try:
        async with httpx.AsyncClient(timeout=90.0, follow_redirects=True) as http_client:
            response = await http_client.post(url, json=final_payload)

            if response.status_code != 200:
                print(f"[ERROR] Optimization Failed ({response.status_code}): {response.text}")
                return ValidationResponse(status="error", message=f"Optimization Error ({response.status_code})")

            result_data = response.json()
            return ValidationResponse(
                status="success",
                data=result_data,
                message="Optimization successful"
            )
    except Exception as e:
        print(f"[EXCEPTION] Optimization Error: {e}")
        return ValidationResponse(status="error", message=str(e))

def extract_value_from_text(text: str, patterns: list) -> Optional[float]:
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                return float(match.group(1))
            except:
                continue
    return None

# ---------------------------------------------------------
# API ROUTES
# ---------------------------------------------------------

@app.get("/")
async def root():
    return {"message": "Wastewater API 3.7.0 (Sensor Integrated)"}

@app.post("/register")
async def register(user: UserCreate):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database connection failed")
    if await users_collection.find_one({"username": user.username}):
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_password = get_password_hash(user.password)
    user_dict = user.dict()
    user_dict["hashed_password"] = hashed_password
    del user_dict["password"]
    await users_collection.insert_one(user_dict)
    return {"message": "User created successfully"}

@app.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database connection failed")
    user = await users_collection.find_one({"username": form_data.username})
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password")
    access_token = create_access_token(data={"sub": user["username"]})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/history")
async def get_history(limit: int = 20, current_user: dict = Depends(get_current_user)):
    if simulations_collection is None:
        return {"status": "error", "message": "Database unavailable"}
    try:
        cursor = simulations_collection.find({"user_id": str(current_user["_id"])}).sort("timestamp", -1).limit(limit)
        simulations = await cursor.to_list(length=limit)
        for sim in simulations:
            sim["id"] = str(sim["_id"])
            del sim["_id"]
        return {"status": "success", "data": simulations}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.get("/api/primary/defaults")
async def get_primary_defaults():
    return {"status": "success", "data": PrimaryInput().dict()}

@app.post("/api/primary/auto-generate", response_model=ValidationResponse)
async def auto_generate_primary(
    influent: PrimaryInfluentOverride,
    current_user: dict = Depends(get_current_user),
):
    try:
        base_config = PrimaryInput().dict()
        overrides = {}
        if influent.pH is not None: overrides["pH"] = influent.pH
        if influent.TDS is not None: overrides["TDS_in_mgL"] = influent.TDS
        if influent.BOD is not None: overrides["BOD5_in_mgL"] = influent.BOD
        if influent.COD is not None: overrides["COD_in_mgL"] = influent.COD
        if influent.turbidity is not None: overrides["turbidity_in_NTU"] = influent.turbidity
        if influent.nitrates is not None: overrides["nitrates_in_mgL"] = influent.nitrates
        if influent.hardness is not None: overrides["hardness_in_mgL"] = influent.hardness

        current_config = {**base_config, **overrides}

        request_payload = {
            "current_config": current_config,
            "mode": "balanced",
            "n_samples": 80,
            "top_k": 3,
        }
        print("[INFO] Auto-generating primary configuration with influent overrides...")
        return await call_optimization_api(PRIMARY_OPTIMIZE_URL, request_payload)
    except Exception as e:
        print(f"[ERROR] Auto-generation failed: {e}")
        return ValidationResponse(status="error", message=str(e))

@app.post("/api/primary/validate", response_model=ValidationResponse)
async def validate_primary(input_data: PrimaryInput, current_user: dict = Depends(get_current_user)):
    return await call_ml_api(PRIMARY_MODEL_URL, input_data.dict(), "primary", current_user)

@app.post("/api/secondary/validate", response_model=ValidationResponse)
async def validate_secondary(input_data: SecondaryInput, current_user: dict = Depends(get_current_user)):
    return await call_ml_api(SECONDARY_MODEL_URL, input_data.dict(), "secondary", current_user)

@app.post("/api/tertiary/validate", response_model=ValidationResponse)
async def validate_tertiary(input_data: TertiaryInput, current_user: dict = Depends(get_current_user)):
    return await call_ml_api(TERTIARY_MODEL_URL, input_data.dict(), "tertiary", current_user)

@app.post("/api/primary/optimize", response_model=ValidationResponse)
async def optimize_primary(request: OptimizationRequest, current_user: dict = Depends(get_current_user)):
    if not request.current_config:
        request.current_config = PrimaryInput().dict()
    return await call_optimization_api(PRIMARY_OPTIMIZE_URL, request.dict())

@app.post("/api/secondary/optimize", response_model=ValidationResponse)
async def optimize_secondary(request: OptimizationRequest, current_user: dict = Depends(get_current_user)):
    return await call_optimization_api(SECONDARY_OPTIMIZE_URL, request.dict())

@app.post("/api/tertiary/optimize", response_model=ValidationResponse)
async def optimize_tertiary(request: OptimizationRequest, current_user: dict = Depends(get_current_user)):
    response = await call_optimization_api(TERTIARY_OPTIMIZE_URL, request.dict())
    if response.status == "success" and response.data:
        try:
            if "candidates" in response.data:
                for candidate in response.data["candidates"]:
                    outputs = candidate.get("outputs", {})
                    agri_score = outputs.get("meets_agricultural_reuse", -999)
                    ind_score = outputs.get("meets_industrial_reuse", -999)
                    pot_score = outputs.get("meets_potable_reuse", -999)
                    reuse_scores = {
                        "Agricultural Reuse": agri_score,
                        "Industrial Reuse": ind_score,
                        "Potable Reuse": pot_score
                    }
                    best_reuse_category = max(reuse_scores, key=reuse_scores.get)
                    candidate["recommended_reuse_category"] = best_reuse_category
        except Exception as e:
            print(f"[WARNING] Error calculating reuse category: {e}")
    return response

@app.post("/api/extract-pdf")
async def extract_pdf_data(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF")
    try:
        contents = await file.read()
        reader = PdfReader(io.BytesIO(contents))
        full_text = ""
        for page in reader.pages:
            full_text += page.extract_text() + "\n"

        extracted_data = {}
        patterns = {
            "Q_in_mld": [r"flow\s*rate\s*[:=\-]?\s*(\d+\.?\d*)", r"inflow\s*[:=\-]?\s*(\d+\.?\d*)", r"Q\s*[:=\-]?\s*(\d+\.?\d*)"],
            "temp_C": [r"Temp(?:erature)?\s*[:=\-]?\s*(\d+\.?\d*)"],
            "pH": [r"pH\s*[:=\-]?\s*(\d+\.?\d*)", r"acidity\s*[:=\-]?\s*(\d+\.?\d*)"],
            "TSS_in_mgL": [r"TSS\s*[:=\-]?\s*(\d+\.?\d*)", r"Suspended\s*Solids\s*[:=\-]?\s*(\d+\.?\d*)"],
            "BOD5_in_mgL": [r"BOD(?:5)?\s*[:=\-]?\s*(\d+\.?\d*)", r"Biochemical\s*Oxygen\s*[:=\-]?\s*(\d+\.?\d*)"],
            "COD_in_mgL": [r"COD\s*[:=\-]?\s*(\d+\.?\d*)", r"Chemical\s*Oxygen\s*[:=\-]?\s*(\d+\.?\d*)"],
            "oil_grease_in_mgL": [r"Oil\s*&\s*Grease\s*[:=\-]?\s*(\d+\.?\d*)", r"O&G\s*[:=\-]?\s*(\d+\.?\d*)"],
            "NH4_in_mgL": [r"Ammonia\s*[:=\-]?\s*(\d+\.?\d*)", r"NH4\s*[:=\-]?\s*(\d+\.?\d*)"],
            "NO3_in_mgL": [r"Nitrate\s*[:=\-]?\s*(\d+\.?\d*)", r"NO3\s*[:=\-]?\s*(\d+\.?\d*)"],
            "TP_in_ter_mgL": [r"Phosphorus\s*[:=\-]?\s*(\d+\.?\d*)", r"TP\s*[:=\-]?\s*(\d+\.?\d*)"],
            "turbidity_in_NTU": [r"Turbidity\s*[:=\-]?\s*(\d+\.?\d*)"],
            "Ecoli_in_CFU_100mL": [r"E\.?\s*Coli\s*[:=\-]?\s*(\d+\.?\d*)", r"Coliforms\s*[:=\-]?\s*(\d+\.?\d*)"],
            "micropollutant_in_ugL": [r"Micropollutant(?:s)?\s*[:=\-]?\s*(\d+\.?\d*)", r"Trace\s*Pharm(?:aceuticals)?\s*[:=\-]?\s*(\d+\.?\d*)"]
        }
        for key, pattern_list in patterns.items():
            val = extract_value_from_text(full_text, pattern_list)
            if val is not None:
                extracted_data[key] = val
                if key == "TSS_in_mgL":
                    extracted_data["TSS_in_bio_mgL"] = val
                    extracted_data["TSS_after_bio_mgL"] = val
                if key == "BOD5_in_mgL":
                    extracted_data["BOD5_in_bio_mgL"] = val
                    extracted_data["BOD_in_ter_mgL"] = val
                if key == "COD_in_mgL":
                    extracted_data["COD_in_bio_mgL"] = val
                    extracted_data["COD_in_ter_mgL"] = val
                if key == "Q_in_mld":
                    extracted_data["Q_bio_mld"] = val
                    extracted_data["Q_ter_mld"] = val
                if key == "pH":
                    extracted_data["pH_bulk"] = val
                if key == "NH4_in_mgL":
                    extracted_data["NH4_in_ter_mgL"] = val
                if key == "NO3_in_mgL":
                    extracted_data["NO3_in_ter_mgL"] = val
        return {"status": "success", "extracted_data": extracted_data, "message": "Extracted from PDF"}
    except Exception as e:
        print(f"PDF Error: {e}")
        return {"status": "error", "message": "Failed to parse PDF file."}

# ---------------------------------------------------------
# UPDATE: SENSOR / INFLUENT PROXY ENDPOINT
# ---------------------------------------------------------

@app.get("/api/influent")
async def fetch_influent_from_external(source_url: Optional[str] = None):
    """
    Fetches sensor data.
    If 'source_url' is provided, it uses that (legacy support).
    Otherwise, it defaults to the hardcoded EXTERNAL_SENSOR_URL.
    """
    target_url = source_url if source_url else EXTERNAL_SENSOR_URL

    print(f"[INFO] Fetching influent data from: {target_url}")

    # Basic URL sanity check
    try:
        parsed = urlparse(target_url)
        if parsed.scheme not in ("http", "https"):
            raise HTTPException(status_code=400, detail="Invalid URL scheme")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid URL")

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as http_client:
            resp = await http_client.get(target_url)

        if resp.status_code != 200:
            print(f"[ERROR] External sensor error ({resp.status_code}): {resp.text}")
            raise HTTPException(
                status_code=resp.status_code,
                detail=f"Upstream sensor error ({resp.status_code})",
            )

        raw_data = resp.json()
        print(f"[DEBUG] Raw sensor data: {raw_data}")

        # ---------------------------------------------------------
        # DATA NORMALIZATION (Map External Keys -> Internal Schema)
        # ---------------------------------------------------------
        # We try to map keys from the sensor to the 'PrimaryInput' fields.
        # This allows the frontend to simply spread the result into the form.
        normalized = {}

        # 1. pH
        normalized["pH"] = raw_data.get("ph") or raw_data.get("pH") or raw_data.get("PH")

        # 2. BOD
        bod_val = (
            raw_data.get("bod") or raw_data.get("BOD") or
            raw_data.get("bod5") or raw_data.get("BOD5")
        )
        if bod_val is not None:
            normalized["BOD5_in_mgL"] = bod_val
            normalized["bod"] = bod_val # Keep simple key for UI display if needed

        # 3. COD
        cod_val = raw_data.get("cod") or raw_data.get("COD")
        if cod_val is not None:
            normalized["COD_in_mgL"] = cod_val
            normalized["cod"] = cod_val

        # 4. TDS
        tds_val = raw_data.get("tds") or raw_data.get("TDS")
        if tds_val is not None:
            normalized["TDS_in_mgL"] = tds_val
            normalized["tds"] = tds_val

        # 5. TSS
        tss_val = raw_data.get("tss") or raw_data.get("TSS")
        if tss_val is not None:
            normalized["TSS_in_mgL"] = tss_val
            normalized["tss"] = tss_val

        # 6. Flow Rate (Q)
        flow_val = (
            raw_data.get("flowRate") or raw_data.get("flow_rate") or
            raw_data.get("flow") or raw_data.get("Q") or raw_data.get("q")
        )
        if flow_val is not None:
            normalized["Q_in_mld"] = flow_val
            normalized["flowRate"] = flow_val

        # 7. Turbidity
        turb_val = raw_data.get("turbidity") or raw_data.get("Turbidity")
        if turb_val is not None:
            normalized["turbidity_in_NTU"] = turb_val
            normalized["turbidity"] = turb_val

        # 8. Hardness
        hard_val = raw_data.get("hardness") or raw_data.get("Hardness")
        if hard_val is not None:
            normalized["hardness_in_mgL"] = hard_val
            normalized["hardness"] = hard_val

        # 9. Nitrates / TN
        nitrate_val = (
            raw_data.get("nitrates") or raw_data.get("Nitrates") or
            raw_data.get("tn") or raw_data.get("TN")
        )
        if nitrate_val is not None:
            normalized["nitrates_in_mgL"] = nitrate_val
            normalized["nitrates"] = nitrate_val

        # Merge normalized fields ON TOP of the raw data.
        # This ensures we have specific internal keys (e.g. "TDS_in_mgL")
        # AND original keys (e.g. "tds") available for the frontend.
        result = {**raw_data, **normalized}

        return result

    except HTTPException:
        raise
    except Exception as e:
        print(f"[EXCEPTION] Failed to fetch influent from external source: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch influent data: {e}")

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)