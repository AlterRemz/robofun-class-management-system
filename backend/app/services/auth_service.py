from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    get_user_with_relations,
    hash_password,
    verify_password,
)
from app.models import Level, Student, User, UserRole
from app.schemas.auth import (
    LoginRequest,
    RegisterRequest,
    StudentSummary,
    TeacherSummary,
    TokenResponse,
    UserProfileResponse,
)


def build_user_profile(user: User) -> UserProfileResponse:
    students = [
        StudentSummary(
            id=student.id,
            name=student.name,
            level_id=student.level_id,
            level_name=student.level.name,
            birth_date=student.birth_date,
            trial_used=student.trial_used,
        )
        for student in user.students
    ]

    teacher_profile = None
    if user.teacher_profile is not None:
        teacher_profile = TeacherSummary(
            id=user.teacher_profile.id,
            name=user.teacher_profile.name,
            level_id=user.teacher_profile.level_id,
            level_name=user.teacher_profile.level.name,
        )

    return UserProfileResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        phone=user.phone,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        students=students,
        teacher_profile=teacher_profile,
    )


def register_parent(db: Session, payload: RegisterRequest) -> TokenResponse:
    normalized_email = payload.email.strip().lower()

    existing_user = db.scalar(select(User).where(User.email == normalized_email))
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email sudah terdaftar.",
        )

    level = db.scalar(select(Level).where(Level.id == payload.level_id))
    if not level:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Level pembelajaran tidak ditemukan.",
        )

    user = User(
        name=payload.parent_name,
        email=normalized_email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        role=UserRole.PARENT,  # Wajib dikunci di backend, anti privilege escalation
        is_active=True,
    )

    try:
        db.add(user)
        db.flush()  # Ambil user.id tanpa commit dulu

        student = Student(
            parent_id=user.id,
            level_id=level.id,
            name=payload.student_name,
            birth_date=payload.student_birth_date,
            trial_used=False,
        )
        db.add(student)
        db.commit()  # User + Student tersimpan bareng dalam 1 transaksi
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email sudah terdaftar.",
        ) from exc

    created_user = get_user_with_relations(db, user_id=user.id)
    access_token = create_access_token(user_id=created_user.id, role=created_user.role)

    return TokenResponse(
        access_token=access_token,
        user=build_user_profile(created_user),
    )


def authenticate_user(db: Session, payload: LoginRequest) -> TokenResponse:
    normalized_email = payload.email.strip().lower()
    user = get_user_with_relations(db, email=normalized_email)

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau kata sandi salah.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun sedang dinonaktifkan. Hubungi admin.",
        )

    access_token = create_access_token(user_id=user.id, role=user.role)

    return TokenResponse(
        access_token=access_token,
        user=build_user_profile(user),
    )