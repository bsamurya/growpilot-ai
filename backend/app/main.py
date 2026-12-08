import os
from typing import Optional
from uuid import UUID
import jwt
from jwt import PyJWKClient
from fastapi import FastAPI, Depends, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

DATABASE_URL = os.environ['DATABASE_URL']
SUPABASE_URL = os.environ['SUPABASE_URL'].rstrip('/')
JWT_ISSUER = f"{SUPABASE_URL}/auth/v1"
JWKS_URL = f"{JWT_ISSUER}/.well-known/jwks.json"
CORS_ORIGINS = [v.strip() for v in os.getenv('CORS_ORIGINS','http://localhost:3000').split(',') if v.strip()]
engine = create_engine(DATABASE_URL, pool_pre_ping=True, pool_size=5, max_overflow=5)
jwks = PyJWKClient(JWKS_URL, cache_keys=True)
app = FastAPI(title='GrowPilot AI API', version='0.3.0')
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=True,
                   allow_methods=['GET','POST','PATCH','OPTIONS'],
                   allow_headers=['Authorization','Content-Type','X-Business-ID'])

class LeadIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    phone: str = Field(default='', max_length=40)
    email: str = Field(default='', max_length=200)
    source: str = Field(default='Website', max_length=80)
    notes: str = Field(default='', max_length=5000)
class LeadStatusIn(BaseModel):
    status: str = Field(pattern='^(New|Interested|Follow-up|Converted|Lost)$')
class ReplyRequest(BaseModel):
    business_type: str = Field(default='local business', max_length=100)
    customer_message: str = Field(min_length=1, max_length=3000)
    tone: str = Field(default='helpful and professional', max_length=100)

def get_db():
    with Session(engine) as db:
        yield db

def current_user_id(authorization: Optional[str] = Header(default=None)) -> str:
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail='Bearer token required')
    token = authorization.removeprefix('Bearer ').strip()
    try:
        key = jwks.get_signing_key_from_jwt(token)
        claims = jwt.decode(token, key.key, algorithms=['ES256','RS256'], audience='authenticated',
                            issuer=JWT_ISSUER, options={'require':['exp','sub','iss','aud']})
        return str(UUID(claims['sub']))
    except Exception:
        raise HTTPException(status_code=401, detail='Invalid or expired access token')

def authorized_business(user_id: str = Depends(current_user_id),
                        business_id: Optional[str] = Header(default=None, alias='X-Business-ID'),
                        db: Session = Depends(get_db)) -> str:
    if not business_id: raise HTTPException(status_code=400, detail='X-Business-ID is required')
    try: bid = str(UUID(business_id))
    except ValueError: raise HTTPException(status_code=400, detail='Invalid business ID')
    member = db.execute(text('select 1 from public.business_members where business_id=:bid and user_id=:uid'),
                        {'bid':bid,'uid':user_id}).first()
    if not member: raise HTTPException(status_code=403, detail='Business access denied')
    return bid

@app.get('/health')
def health(): return {'status':'ok','service':'growpilot-api'}

@app.get('/api/leads')
def list_leads(bid: str = Depends(authorized_business), db: Session = Depends(get_db)):
    rows = db.execute(text('''select id,name,phone,email,source,status,notes,created_at from public.leads
                              where business_id=:bid order by created_at desc limit 200'''), {'bid':bid}).mappings().all()
    return [dict(row) for row in rows]

@app.post('/api/leads')
def create_lead(payload: LeadIn, bid: str = Depends(authorized_business), db: Session = Depends(get_db)):
    row = db.execute(text('''insert into public.leads (business_id,name,phone,email,source,notes)
                             values (:bid,:name,:phone,:email,:source,:notes) returning id,name,status'''),
                     {'bid':bid,**payload.model_dump()}).mappings().one()
    db.commit(); return dict(row)

@app.patch('/api/leads/{lead_id}')
def update_lead(lead_id: UUID, payload: LeadStatusIn, bid: str = Depends(authorized_business), db: Session = Depends(get_db)):
    row = db.execute(text('''update public.leads set status=:status where id=:id and business_id=:bid
                             returning id,status'''), {'id':str(lead_id),'bid':bid,'status':payload.status}).mappings().first()
    if not row: raise HTTPException(status_code=404, detail='Lead not found')
    db.commit(); return dict(row)

@app.post('/api/ai/draft-reply')
def draft_reply(payload: ReplyRequest, bid: str = Depends(authorized_business)):
    api_key = os.getenv('OPENAI_API_KEY')
    if not api_key: raise HTTPException(status_code=503, detail='AI drafting is not configured')
    from openai import OpenAI
    client = OpenAI(api_key=api_key)
    result = client.chat.completions.create(model=os.getenv('OPENAI_MODEL','gpt-4.1-mini'), temperature=0.3,
        messages=[{'role':'system','content':f'Write concise customer-service replies for a {payload.business_type}. Tone: {payload.tone}. Do not invent prices, availability or policies.'},
                  {'role':'user','content':payload.customer_message}])
    return {'draft':result.choices[0].message.content or ''}
