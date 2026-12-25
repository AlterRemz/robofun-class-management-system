from datetime import date, time

from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    Integer,
    String,
    Time,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import ScheduleStatus, pg_enum
from app.models.user import Teacher

class ClassSession(Base):
    __tablename__ = "class_session"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)

    schedules: Mapped[list["Schedule"]] = relationship(back_populates="session")

class Schedule(Base):
    __tablename__ = "schedules"
    __table_args__ = (
        UniqueConstraint(
            "teacher_id",
            "session_id",
            "schedule_date",
            name="uq_schedule_teacher_session_date",
        ),
        CheckConstraint(
            "max_capacity >= 1 AND max_capacity <= 3",
            name="ck_schedule_max_capacity",
        )
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    teacher_id: Mapped[int] = mapped_column(
        ForeignKey("teachers.id", ondelete="RESTRICT"), nullable=False
    )
    session_id: Mapped[int] = mapped_column(
        ForeignKey("class_session.id", ondelete="RESTRICT"), nullable=False
    )
    schedule_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    max_capacity: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    status: Mapped[ScheduleStatus] = mapped_column(
        pg_enum(ScheduleStatus, "schedule_status"),
        default=ScheduleStatus.OPEN,
        nullable=False,
    )

    teacher: Mapped["Teacher"] = relationship()
    session: Mapped["ClassSession"] = relationship(back_populates="schedules")