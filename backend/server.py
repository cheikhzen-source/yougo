from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'moov-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 720  # 30 days

# Commission Configuration
COMMISSION_RATE = 0.05  # 5%
COMMISSION_PHONE_WAVE = "+221775090772"
COMMISSION_PHONE_ORANGE = "+221775090772"

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============ MODELS ============

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    phone: str
    name: str
    user_type: Literal["passenger", "driver"]  # passager ou chauffeur
    rating: float = 5.0
    total_rides: int = 0
    profile_image: Optional[str] = None
    driver_status: Optional[Literal["online", "offline", "in_ride"]] = "offline"  # pour chauffeurs
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class OTPRequest(BaseModel):
    phone: str

class OTPVerify(BaseModel):
    phone: str
    otp: str
    user_type: Literal["passenger", "driver"]
    name: Optional[str] = None

class OTPRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    phone: str
    otp: str
    expires_at: datetime

class Ride(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    passenger_id: str
    passenger_name: str
    passenger_phone: str
    driver_id: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    pickup_location: dict  # {lat, lng, address}
    dropoff_location: dict  # {lat, lng, address}
    status: Literal["pending", "accepted", "driver_arriving", "in_progress", "completed", "cancelled"]
    price: float
    payment_method: Literal["wave", "orange_money", "freemoney", "cash"]
    current_location: Optional[dict] = None  # Position actuelle du chauffeur
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    accepted_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class RideCreate(BaseModel):
    pickup_location: dict
    dropoff_location: dict
    payment_method: Literal["wave", "orange_money", "freemoney", "cash"]

class RideUpdate(BaseModel):
    status: Optional[Literal["accepted", "driver_arriving", "in_progress", "completed", "cancelled"]] = None
    current_location: Optional[dict] = None

class Rating(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ride_id: str
    from_user_id: str
    to_user_id: str
    rating: float  # 1-5
    comment: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RatingCreate(BaseModel):
    ride_id: str
    to_user_id: str
    rating: float
    comment: Optional[str] = None

class DriverStatusUpdate(BaseModel):
    status: Literal["online", "offline"]

class Commission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ride_id: str
    amount: float
    commission_rate: float
    total_ride_price: float
    payment_method: Literal["wave", "orange_money"]
    recipient_phone: str
    status: Literal["pending", "paid"] = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============ AUTH HELPERS ============

def create_token(user_id: str, user_type: str) -> str:
    payload = {
        "user_id": user_id,
        "user_type": user_type,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expiré")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")

# ============ AUTH ROUTES ============

@api_router.post("/auth/send-otp")
async def send_otp(request: OTPRequest):
    """Simule l'envoi d'un OTP. Pour le MVP, on génère un code 1234 pour tous."""
    otp_code = "1234"  # Code fixe pour MVP
    
    # Sauvegarder l'OTP (expire dans 5 minutes)
    otp_record = {
        "phone": request.phone,
        "otp": otp_code,
        "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
    }
    
    # Supprimer les anciens OTPs pour ce numéro
    await db.otps.delete_many({"phone": request.phone})
    await db.otps.insert_one(otp_record)
    
    return {
        "success": True,
        "message": f"Code OTP envoyé au {request.phone}",
        "dev_otp": otp_code  # En prod, ne pas renvoyer le code !
    }

@api_router.post("/auth/verify-otp")
async def verify_otp(request: OTPVerify):
    """Vérifie l'OTP et crée/connecte l'utilisateur."""
    
    # Vérifier l'OTP
    otp_record = await db.otps.find_one({"phone": request.phone, "otp": request.otp})
    
    if not otp_record:
        raise HTTPException(status_code=400, detail="Code OTP invalide")
    
    # Vérifier expiration
    expires_at = datetime.fromisoformat(otp_record["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Code OTP expiré")
    
    # Trouver ou créer l'utilisateur
    user_doc = await db.users.find_one({"phone": request.phone, "user_type": request.user_type}, {"_id": 0})
    
    if user_doc:
        user = User(**user_doc)
    else:
        # Créer nouvel utilisateur
        if not request.name:
            raise HTTPException(status_code=400, detail="Le nom est requis pour un nouvel utilisateur")
        
        user = User(
            phone=request.phone,
            name=request.name,
            user_type=request.user_type
        )
        user_dict = user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        await db.users.insert_one(user_dict)
    
    # Générer token JWT
    token = create_token(user.id, user.user_type)
    
    # Supprimer l'OTP utilisé
    await db.otps.delete_one({"phone": request.phone, "otp": request.otp})
    
    return {
        "token": token,
        "user": user.model_dump()
    }

# ============ USER ROUTES ============

@api_router.get("/users/me")
async def get_current_user(payload: dict = Depends(verify_token)):
    """Récupère le profil de l'utilisateur connecté."""
    user_doc = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return user_doc

@api_router.put("/users/driver-status")
async def update_driver_status(status_update: DriverStatusUpdate, payload: dict = Depends(verify_token)):
    """Met à jour le statut du chauffeur (online/offline)."""
    if payload["user_type"] != "driver":
        raise HTTPException(status_code=403, detail="Réservé aux chauffeurs")
    
    result = await db.users.update_one(
        {"id": payload["user_id"]},
        {"$set": {"driver_status": status_update.status}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    return {"success": True, "status": status_update.status}

# ============ RIDE ROUTES ============

@api_router.post("/rides")
async def create_ride(ride_create: RideCreate, payload: dict = Depends(verify_token)):
    """Crée une nouvelle demande de course (passager)."""
    if payload["user_type"] != "passenger":
        raise HTTPException(status_code=403, detail="Réservé aux passagers")
    
    # Récupérer infos passager
    passenger = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if not passenger:
        raise HTTPException(status_code=404, detail="Passager non trouvé")
    
    # Calculer prix (simulation simple basée sur distance approximative)
    pickup_lat = ride_create.pickup_location.get("lat", 0)
    pickup_lng = ride_create.pickup_location.get("lng", 0)
    dropoff_lat = ride_create.dropoff_location.get("lat", 0)
    dropoff_lng = ride_create.dropoff_location.get("lng", 0)
    
    # Distance approximative en degrés (pas précise, mais OK pour MVP)
    distance = ((dropoff_lat - pickup_lat)**2 + (dropoff_lng - pickup_lng)**2)**0.5
    base_price = 1000  # FCFA - Prix de base réduit
    price_per_km = 150  # FCFA - Tarif par km réduit
    estimated_distance = distance * 111  # Conversion approximative en km
    price = base_price + (estimated_distance * price_per_km)
    price = round(price, -2)  # Arrondir à 100 FCFA près
    
    ride = Ride(
        passenger_id=passenger["id"],
        passenger_name=passenger["name"],
        passenger_phone=passenger["phone"],
        pickup_location=ride_create.pickup_location,
        dropoff_location=ride_create.dropoff_location,
        status="pending",
        price=price,
        payment_method=ride_create.payment_method
    )
    
    ride_dict = ride.model_dump()
    ride_dict['created_at'] = ride_dict['created_at'].isoformat()
    await db.rides.insert_one(ride_dict)
    
    return ride.model_dump()

@api_router.get("/rides/available")
async def get_available_rides(payload: dict = Depends(verify_token)):
    """Liste les courses disponibles pour les chauffeurs."""
    if payload["user_type"] != "driver":
        raise HTTPException(status_code=403, detail="Réservé aux chauffeurs")
    
    rides = await db.rides.find({"status": "pending"}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return rides

@api_router.get("/rides/my-rides")
async def get_my_rides(payload: dict = Depends(verify_token)):
    """Récupère l'historique des courses de l'utilisateur."""
    user_id = payload["user_id"]
    user_type = payload["user_type"]
    
    if user_type == "passenger":
        query = {"passenger_id": user_id}
    else:
        query = {"driver_id": user_id}
    
    rides = await db.rides.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return rides

@api_router.get("/rides/{ride_id}")
async def get_ride(ride_id: str, payload: dict = Depends(verify_token)):
    """Récupère les détails d'une course."""
    ride = await db.rides.find_one({"id": ride_id}, {"_id": 0})
    if not ride:
        raise HTTPException(status_code=404, detail="Course non trouvée")
    return ride

@api_router.post("/rides/{ride_id}/accept")
async def accept_ride(ride_id: str, payload: dict = Depends(verify_token)):
    """Accepte une course (chauffeur)."""
    if payload["user_type"] != "driver":
        raise HTTPException(status_code=403, detail="Réservé aux chauffeurs")
    
    # Récupérer infos chauffeur
    driver = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if not driver:
        raise HTTPException(status_code=404, detail="Chauffeur non trouvé")
    
    # Vérifier que la course existe et est disponible
    ride = await db.rides.find_one({"id": ride_id, "status": "pending"})
    if not ride:
        raise HTTPException(status_code=404, detail="Course non disponible")
    
    # Accepter la course
    result = await db.rides.update_one(
        {"id": ride_id},
        {"$set": {
            "driver_id": driver["id"],
            "driver_name": driver["name"],
            "driver_phone": driver["phone"],
            "status": "accepted",
            "accepted_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Mettre à jour le statut du chauffeur
    await db.users.update_one(
        {"id": payload["user_id"]},
        {"$set": {"driver_status": "in_ride"}}
    )
    
    updated_ride = await db.rides.find_one({"id": ride_id}, {"_id": 0})
    return updated_ride

@api_router.put("/rides/{ride_id}")
async def update_ride(ride_id: str, ride_update: RideUpdate, payload: dict = Depends(verify_token)):
    """Met à jour une course (statut, position)."""
    
    ride = await db.rides.find_one({"id": ride_id})
    if not ride:
        raise HTTPException(status_code=404, detail="Course non trouvée")
    
    # Vérifier les permissions
    if payload["user_type"] == "passenger" and ride["passenger_id"] != payload["user_id"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    if payload["user_type"] == "driver" and ride.get("driver_id") != payload["user_id"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    update_data = {}
    if ride_update.status:
        update_data["status"] = ride_update.status
        if ride_update.status == "completed":
            update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
            # Incrémenter le compteur de courses
            await db.users.update_one({"id": ride["passenger_id"]}, {"$inc": {"total_rides": 1}})
            if ride.get("driver_id"):
                await db.users.update_one({"id": ride["driver_id"]}, {"$inc": {"total_rides": 1}})
                # Remettre le chauffeur en ligne
                await db.users.update_one({"id": ride["driver_id"]}, {"$set": {"driver_status": "online"}})
            
            # Calculer et enregistrer la commission
            commission_amount = ride["price"] * COMMISSION_RATE
            
            # Déterminer le numéro de commission selon la méthode de paiement
            recipient_phone = COMMISSION_PHONE_WAVE if ride["payment_method"] == "wave" else COMMISSION_PHONE_ORANGE
            payment_method_commission = "wave" if ride["payment_method"] == "wave" else "orange_money"
            
            commission = Commission(
                ride_id=ride_id,
                amount=commission_amount,
                commission_rate=COMMISSION_RATE,
                total_ride_price=ride["price"],
                payment_method=payment_method_commission,
                recipient_phone=recipient_phone,
                status="pending"
            )
            
            commission_dict = commission.model_dump()
            commission_dict['created_at'] = commission_dict['created_at'].isoformat()
            await db.commissions.insert_one(commission_dict)
    
    if ride_update.current_location:
        update_data["current_location"] = ride_update.current_location
    
    if update_data:
        await db.rides.update_one({"id": ride_id}, {"$set": update_data})
    
    updated_ride = await db.rides.find_one({"id": ride_id}, {"_id": 0})
    return updated_ride

# ============ RATING ROUTES ============

@api_router.post("/ratings")
async def create_rating(rating_create: RatingCreate, payload: dict = Depends(verify_token)):
    """Crée une note après une course."""
    
    # Vérifier que la course existe et est complétée
    ride = await db.rides.find_one({"id": rating_create.ride_id, "status": "completed"})
    if not ride:
        raise HTTPException(status_code=404, detail="Course non trouvée ou non terminée")
    
    # Vérifier que l'utilisateur fait partie de la course
    if payload["user_id"] not in [ride["passenger_id"], ride.get("driver_id")]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    # Vérifier qu'on note bien l'autre personne
    if rating_create.to_user_id == payload["user_id"]:
        raise HTTPException(status_code=400, detail="Impossible de se noter soi-même")
    
    rating = Rating(
        ride_id=rating_create.ride_id,
        from_user_id=payload["user_id"],
        to_user_id=rating_create.to_user_id,
        rating=rating_create.rating,
        comment=rating_create.comment
    )
    
    rating_dict = rating.model_dump()
    rating_dict['created_at'] = rating_dict['created_at'].isoformat()
    await db.ratings.insert_one(rating_dict)
    
    # Mettre à jour la moyenne de l'utilisateur noté
    all_ratings = await db.ratings.find({"to_user_id": rating_create.to_user_id}, {"_id": 0}).to_list(1000)
    if all_ratings:
        avg_rating = sum(r["rating"] for r in all_ratings) / len(all_ratings)
        await db.users.update_one(
            {"id": rating_create.to_user_id},
            {"$set": {"rating": round(avg_rating, 1)}}
        )
    
    return rating.model_dump()

@api_router.get("/ratings/ride/{ride_id}")
async def get_ride_ratings(ride_id: str):
    """Récupère les notes d'une course."""
    ratings = await db.ratings.find({"ride_id": ride_id}, {"_id": 0}).to_list(10)
    return ratings

# ============ PAYMENT ROUTES ============

@api_router.post("/payments/estimate")
async def estimate_price(pickup_location: dict, dropoff_location: dict):
    """Estime le prix d'une course."""
    pickup_lat = pickup_location.get("lat", 0)
    pickup_lng = pickup_location.get("lng", 0)
    dropoff_lat = dropoff_location.get("lat", 0)
    dropoff_lng = dropoff_location.get("lng", 0)
    
    distance = ((dropoff_lat - pickup_lat)**2 + (dropoff_lng - pickup_lng)**2)**0.5
    base_price = 1000  # FCFA - Prix de base réduit
    price_per_km = 150  # FCFA - Tarif par km réduit
    estimated_distance = distance * 111
    price = base_price + (estimated_distance * price_per_km)
    price = round(price, -2)
    
    return {
        "estimated_distance_km": round(estimated_distance, 1),
        "base_price": base_price,
        "price": price,
        "currency": "FCFA"
    }

# ============ COMMISSION ROUTES ============

@api_router.get("/commissions")
async def get_all_commissions(payload: dict = Depends(verify_token)):
    """Récupère toutes les commissions (pour admin)."""
    commissions = await db.commissions.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    # Calculer les totaux
    total_wave = sum(c["amount"] for c in commissions if c["payment_method"] == "wave")
    total_orange = sum(c["amount"] for c in commissions if c["payment_method"] == "orange_money")
    total_pending = sum(c["amount"] for c in commissions if c["status"] == "pending")
    
    return {
        "commissions": commissions,
        "summary": {
            "total_commissions": len(commissions),
            "total_wave": round(total_wave, 2),
            "total_orange_money": round(total_orange, 2),
            "total_all": round(total_wave + total_orange, 2),
            "total_pending": round(total_pending, 2),
            "commission_rate": COMMISSION_RATE * 100,
            "recipient_phone_wave": COMMISSION_PHONE_WAVE,
            "recipient_phone_orange": COMMISSION_PHONE_ORANGE
        }
    }

@api_router.get("/commissions/stats")
async def get_commission_stats(payload: dict = Depends(verify_token)):
    """Statistiques des commissions."""
    commissions = await db.commissions.find({}, {"_id": 0}).to_list(10000)
    
    total_amount = sum(c["amount"] for c in commissions)
    total_wave = sum(c["amount"] for c in commissions if c["payment_method"] == "wave")
    total_orange = sum(c["amount"] for c in commissions if c["payment_method"] == "orange_money")
    pending_count = len([c for c in commissions if c["status"] == "pending"])
    
    return {
        "total_commissions_earned": round(total_amount, 2),
        "by_payment_method": {
            "wave": round(total_wave, 2),
            "orange_money": round(total_orange, 2)
        },
        "pending_payouts": pending_count,
        "commission_rate_percent": COMMISSION_RATE * 100,
        "recipient_phones": {
            "wave": COMMISSION_PHONE_WAVE,
            "orange_money": COMMISSION_PHONE_ORANGE
        },
        "currency": "FCFA"
    }

# ============ ROOT & HEALTH ============

@api_router.get("/")
async def root():
    return {"message": "Bienvenue sur l'API MOOv", "status": "ok"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()