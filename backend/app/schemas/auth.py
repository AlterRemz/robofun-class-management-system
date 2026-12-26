from datetime import date, datetime

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.enums import UserRole


class RegisterRequest(BaseModel):
    parent_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., min_length=8, max_length=25)
    password: str = Field(..., min_length=8, max_length=72)
    student_name: str = Field(..., min_length=2, max_length=100)
    student_birth_date: date | None = None
    level_id: int = Field(..., gt=0)

    @field_validator("parent_name", "student_name")
    @classmethod
    def strip_and_check_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Nama minimal 2 karakter.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        cleaned = value.strip().replace(" ", "").replace("-", "")
        digits = cleaned[1:] if cleaned.startswith("+") else cleaned
        if not digits.isdigit() or not (8 <= len(digits) <= 20):
            raise ValueError("Nomor HP harus berupa angka (8-20 digit).")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Kata sandi maksimal 72 byte.")
        return value

    @field_validator("student_birth_date")
    @classmethod
    def validate_birth_date(cls, value: date | None) -> date | None:
        if value is not None and value > date.today():
            raise ValueError("Tanggal lahir tidak boleh di masa depan.")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=72)


class StudentSummary(BaseModel):
    id: int
    name: str
    level_id: int
    level_name: str
    birth_date: date | None
    trial_used: bool


class TeacherSummary(BaseModel):
    id: int
    name: str
    level_id: int
    level_name: str


class UserProfileResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str | None
    role: UserRole
    is_active: bool
    created_at: datetime
    students: list[StudentSummary] = []
    teacher_profile: TeacherSummary | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfileResponse