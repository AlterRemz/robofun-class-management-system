from enum import Enum as PyEnum

from sqlalchemy import Enum as SAEnum

def pg_enum(enum_cls: type[PyEnum], name: str) -> SAEnum:
    return SAEnum(
        enum_cls,
        name=name,
        native_enum=True,
        values_callable=lambda cls: [member.value for member in cls],
    )

class UserRole(str, PyEnum):
    ADMIN = "admin"
    PARENT = "parent"
    TEACHER = "teacher"

class ScheduleStatus(str, PyEnum):
    OPEN = "open"
    CLOSED = "closed"

class BookingType(str, PyEnum):
    TRIAL = "trial"
    REGULAR = "regular"

class BookingStatus(str, PyEnum):
    PENDING_PAYMENT = "pending_payment"
    PENDING_VERIFICATION = "pending_verification"
    CONFIRMED = "confirmed"
    REJECTED = "rejected"
    COMPLETED = "completed"
    EXPIRED = "expired"

class BookingDetailStatus(str, PyEnum):
    SCHEDULED = "scheduled"
    PRESENT = "present"
    EXCUSED = "excused"
    ABSENT = "absent"
    RESCHEDULED = "rescheduled"

class PaymentStatus(str, PyEnum):
    PENDING = "pending"
    VALID = "valid"
    INVALID = "invalid"

class RescheduleStatus(str, PyEnum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

class AttendanceStatus(str, PyEnum):
    PRESENT = "present"
    EXCUSED = "excused"
    ABSENT = "absent"