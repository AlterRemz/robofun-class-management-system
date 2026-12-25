from datetime import date, time, timedelta
from decimal import Decimal

import bcrypt
from sqlalchemy import select

import app.models
from app.core.database import Base, SessionLocal, engine
from app.models import (
    ClassSession,
    Level,
    Package,
    Schedule,
    ScheduleStatus,
    Student,
    Teacher,
    User,
    UserRole,
)

DEMO_PASSWORD = "robofun123"

LEVEL_NAMES = ["Pra Robotic", "Beginner/Advance"]

SESSION_DEFINITIONS = [
    ("Sesi 1", time(10, 30), time(11, 30)),
    ("Sesi 2", time(12, 30), time(13, 30)),
    ("Sesi 3", time(14, 0), time(15, 0)),
    ("Sesi 4", time(15, 30), time(16, 30)),
    ("Sesi 5", time(17, 0), time(18, 0))
]

TEACHER_DEFINITIONS = [
    ("Dimas Pratama", "dimas@robofun.id", "081230001001", "Pra Robotic"),
    ("Sinta Maharani", "sinta@robofun.id", "081230001002", "Pra Robotic"),
    ("Raka Wibowo", "raka@robofun.id", "081230001003", "Beginner/Advance"),
    ("Ayu Lestari", "ayu@robofun.id", "081230001004", "Beginner/Advance"),
]

PARENT_STUDENT_DEFINITIONS = [
    ("Maya Kusuma", "maya@email.id", "081287650101", "Alya Kusuma", "Pra Robotic"),
    ("Hendra Wijaya", "hendra@email.id", "081322330606", "Reno Wijaya", "Beginner/Advance"),
]

def hash_password(plain_password: str) -> str: 
    return bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def run_seed() -> None: 
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        # Levels
        levels_by_name: dict[str, Level] = {}
        for level_name in LEVEL_NAMES:
            level = db.scalar(select(Level).where(Level.name == level_name))
            if not level: 
                level = Level(name=level_name)
                db.add(level)
                db.flush()
            levels_by_name[level_name] = level

        # Class Sessions
        sessions: list[ClassSession] = []
        for name, start_t, end_t, in SESSION_DEFINITIONS:
            class_session = db.scalar(select(ClassSession).where(ClassSession.name == name))
            if not class_session: 
                class_session = ClassSession(name=name, start_time=start_t, end_time=end_t)
                db.add(class_session) 
                db.flush()
            sessions.append(class_session)

        # Package Reguler
        package = db.scalar(select(Package).where(Package.name == "Paket Reguler"))
        if not package: 
            package = Package(
                name="Paket Reguler",
                total_sessions=4,
                validity_months=2,
                price=Decimal("450000.00"),
                is_active=True,
            )
            db.add(package)

        # Admin
        admin = db.scalar(select(User).where(User.email == "admin@robofun.id"))
        if not admin: 
            admin = User(
                name="Nadia Putri",
                email="admin@robofun.id",
                phone="081211002200",
                password_hash=hash_password(DEMO_PASSWORD),
                role=UserRole.ADMIN,
            )
            db.add(admin)

        # Teacher
        teachers: list[Teacher] = []
        for name, email, phone, level_name in TEACHER_DEFINITIONS: 
            user = db.scalar(select(User).where(User.email == email))
            if not user: 
                user = User(
                    name=name,
                    email=email,
                    phone=phone,
                    password_hash=hash_password(DEMO_PASSWORD),
                    role=UserRole.TEACHER,
                )
                db.add(user)
                db.flush()

            teacher = db.scalar(select(Teacher).where(Teacher.user_id == user.id))
            if not teacher: 
                teacher = Teacher(
                    user_id=user.id,
                    level_id=levels_by_name[level_name].id,
                    name=name,
                )
                db.add(teacher)
                db.flush()
            teachers.append(teacher)

        # Demo Parent & Students
        for parent_name, email, phone, child_name, level_name in PARENT_STUDENT_DEFINITIONS:
            parent = db.scalar(select(User).where(User.email == email))
            if not parent:
                parent = User(
                    name=parent_name,
                    email=email,
                    phone=phone,
                    password_hash=hash_password(DEMO_PASSWORD),
                    role=UserRole.PARENT,
                )
                db.add(parent)
                db.flush()

            student = db.scalar(
                select(Student).where(
                    Student.parent_id == parent.id,
                    Student.name == child_name,
                )
            )
            if not student:
                db.add(
                    Student(
                        parent_id=parent.id,
                        level_id=levels_by_name[level_name].id,
                        name=child_name,
                        trial_used=False,
                    )
                )

        # 7. Jadwal 4 minggu ke depan (Senin-Sabtu x 5 sesi x 4 teacher paralel = 480 slot)
        today = date.today()
        monday_this_week = today - timedelta(days=today.weekday())
        existing_keys = {
            (row.teacher_id, row.session_id, row.schedule_date)
            for row in db.scalars(select(Schedule)).all()
        }

        created_schedules = 0
        for week in range(4):
            for day_offset in range(6):  # 0=Senin .. 5=Sabtu (Minggu libur)
                target_date = monday_this_week + timedelta(weeks=week, days=day_offset)
                for class_session in sessions:
                    for teacher in teachers:
                        key = (teacher.id, class_session.id, target_date)
                        if key not in existing_keys:
                            db.add(
                                Schedule(
                                    teacher_id=teacher.id,
                                    session_id=class_session.id,
                                    schedule_date=target_date,
                                    max_capacity=3,
                                    status=ScheduleStatus.OPEN,
                                )
                            )
                            existing_keys.add(key)
                            created_schedules += 1

        db.commit()
        print(f"Seed selesai! Slot jadwal baru ditambahkan: {created_schedules}")
        print(f"Password akun demo (dev only): {DEMO_PASSWORD}")


if __name__ == "__main__":
    run_seed()