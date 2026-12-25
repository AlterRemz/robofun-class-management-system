from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    AttendanceStatus,
    BookingDetailStatus,
    BookingStatus,
    BookingType,
    PaymentStatus,
    RescheduleStatus,
    pg_enum
)

from app.models.user import Student, User, Teacher
from app.models.schedule import Schedule

class Package(Base):
    __tablename__ = "packages"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    total_sessions: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    validity_months: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint(
            "remaining_session >= 0 AND bonus_sessions >= 0",
            name="ck_booking_sessions_non_negative",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_code: Mapped[str] = mapped_column(String(20), unique=True, index=True,nullable=False)
    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id", ondelete="RESTRICT"), index=True,nullable=False
    )
    package_id: Mapped[int | None] = mapped_column(
        ForeignKey("packages.id", ondelete="RESTRICT"), nullable=False
    )
    booking_type: Mapped[BookingType] = mapped_column(
        pg_enum(BookingType, "booking_type"), nullable=False
    )
    booked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    status: Mapped[BookingStatus] = mapped_column(
        pg_enum(BookingStatus, "booking_status"), nullable=False
    )
    remaining_session: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    bonus_sessions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    valid_until: Mapped[date | None] = mapped_column(Date, nullable=True)
    verified_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)

    student: Mapped["Student"] = relationship()
    package: Mapped["Package | None"] = relationship()
    verified_by: Mapped["User | None"] = relationship(foreign_keys=[verified_by_id])
    details: Mapped[list["BookingDetail"]] = relationship(back_populates="booking")
    payments: Mapped[list["Payment"]] = relationship(back_populates="booking")

class BookingDetail(Base):
    __tablename__ = "booking_details"
    __table_args__ = (
        Index(
            "uq_active_booking_schedule",
            "booking_id", 
            "schedule_id",
            unique=True,
            postgresql_where=text("status != 'rescheduled'")
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    schedule_id: Mapped[int] = mapped_column(
        ForeignKey("schedules.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    is_bonus: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    status: Mapped[BookingDetailStatus] = mapped_column(
        pg_enum(BookingDetailStatus, "booking_detail_status"),
        default=BookingDetailStatus.SCHEDULED,
        nullable=False,
    )

    booking: Mapped["Booking"] = relationship(back_populates="details")
    schedule: Mapped["Schedule"] = relationship()
    attendance: Mapped["Attendance | None"] = relationship(
        back_populates="booking_detail", uselist=False
    )
    reschedules: Mapped[list["Reschedule"]] = relationship(back_populates="booking_detail")

class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="RESTRICT")
    )
    sender_name: Mapped[str] = mapped_column(String(100), nullable=False)
    bank_name: Mapped[str] = mapped_column(String(50), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    transfer_date: Mapped[date] = mapped_column(Date, nullable=False)
    proof_path: Mapped[str] = mapped_column(String(255), nullable=False)
    proof_original_name: Mapped[str] = mapped_column(String(255), nullable=False)
    is_late_payment: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verification_status: Mapped[PaymentStatus] = mapped_column(
        pg_enum(PaymentStatus, "payment_status"), 
        default=PaymentStatus.PENDING,
        nullable=False
    )
    verified_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    create_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    booking: Mapped["Booking"] = relationship(back_populates="payments")
    verified_by: Mapped["User | None"] = relationship(foreign_keys=[verified_by_id])

class Reschedule(Base):
    __tablename__ = "reschedules"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_detail_id: Mapped[int] = mapped_column(
        ForeignKey("booking_details.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    new_schedule_id: Mapped[int] = mapped_column(
        ForeignKey("schedules.id", ondelete="RESTRICT"), nullable=False
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    requested_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    status: Mapped[RescheduleStatus] = mapped_column(
        pg_enum(RescheduleStatus, "reschedule_status"),
        default=RescheduleStatus.PENDING,
        nullable=False
    )
    processed_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    prosessed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    decision_note: Mapped[str | None] = mapped_column(String(255), nullable=True)

    booking_detail: Mapped["BookingDetail"] = relationship(back_populates="reschedules")
    new_schedule: Mapped["Schedule"] = relationship()
    processed_by: Mapped["User | None"] = relationship(foreign_keys=[processed_by_id])

class Attendance(Base):
    __tablename__ = "attendance"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_detail_id: Mapped[int] = mapped_column(
        ForeignKey("booking_details.id", ondelete="RESTRICT"), unique=True, nullable=False
    )
    teacher_id: Mapped[int] = mapped_column(
        ForeignKey("teachers.id", ondelete="RESTRICT"), nullable=False
    )
    status: Mapped[AttendanceStatus] = mapped_column(
        pg_enum(AttendanceStatus, "attendance_status"), nullable=False
    )
    is_late: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    booking_detail: Mapped["BookingDetail"] = relationship(back_populates="attendance")
    teacher: Mapped["Teacher"] = relationship()