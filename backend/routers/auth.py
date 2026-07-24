"""
MindGrow — Auth Router (Neon DB + Custom JWT)
"""

from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from loguru import logger

from database import get_db
from models.database import Profile, ParentChildLink
from schemas import SignUpRequest, SignInRequest, TokenResponse, LinkChildRequest, ProfileOut
from utils.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter()


@router.post("/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def sign_up(payload: SignUpRequest, db: AsyncSession = Depends(get_db)):
    """Register a new Parent or Child account."""
    # Check email not already used
    existing = await db.execute(select(Profile).where(Profile.email == payload.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email is already registered.")

    profile = Profile(
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        display_name=payload.display_name,
    )
    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    token = create_access_token({"sub": str(profile.id), "role": profile.role})
    logger.info(f"New {profile.role} registered: {profile.email}")

    return TokenResponse(
        access_token=token,
        user_id=str(profile.id),
        role=profile.role,
        display_name=profile.display_name,
    )


@router.post("/signin", response_model=TokenResponse)
async def sign_in(payload: SignInRequest, db: AsyncSession = Depends(get_db)):
    """Sign in an existing user and return a JWT."""
    result = await db.execute(select(Profile).where(Profile.email == payload.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(
        access_token=token,
        user_id=str(user.id),
        role=user.role,
        display_name=user.display_name,
    )


@router.post("/link-child")
async def link_child(
    payload: LinkChildRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user),
):
    """Parent links a child account by the child's email."""
    if current_user.role != "parent":
        raise HTTPException(status_code=403, detail="Only parents can link child accounts.")

    result = await db.execute(select(Profile).where(Profile.email == payload.child_email))
    child = result.scalar_one_or_none()

    if not child:
        raise HTTPException(status_code=404, detail="No account found with that email.")
    if child.role != "child":
        raise HTTPException(status_code=400, detail="That account is not a child account.")

    # Check not already linked
    existing = await db.execute(
        select(ParentChildLink)
        .where(ParentChildLink.parent_id == current_user.id)
        .where(ParentChildLink.child_id == child.id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Child already linked to your account.")

    link = ParentChildLink(parent_id=current_user.id, child_id=child.id)
    db.add(link)
    await db.commit()

    return {"message": "Child linked successfully.", "child_id": str(child.id), "child_name": child.display_name}


@router.get("/profile/me", response_model=ProfileOut)
async def get_my_profile(current_user: Profile = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return current_user


@router.get("/profile/{user_id}", response_model=ProfileOut)
async def get_profile(user_id: str, db: AsyncSession = Depends(get_db)):
    """Return any profile by ID."""
    result = await db.execute(select(Profile).where(Profile.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Profile not found.")
    return user
