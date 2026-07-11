from sqlalchemy import Column, Integer, String, Boolean, DateTime, ARRAY
from datetime import datetime
from ..database.session import Base

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_name = Column(String, index=True, nullable=True)
    speciality = Column(String, nullable=True)
    hospital = Column(String, nullable=True)
    interaction_type = Column(String, nullable=True)
    visit_date = Column(String, nullable=True)
    visit_time = Column(String, nullable=True)
    attendees = Column(String, nullable=True)
    discussion = Column(String, nullable=True)
    # SQLite doesn't natively support ARRAY well via SQLAlchemy without a custom type, 
    # but since SQLAlchemy 2.0 or for SQLite we can use a String and parse it, 
    # or use JSON. Let's use String as a comma-separated list for simplicity in SQLite, 
    # but we can try JSON if we want to stick to lists.
    # Actually, SQLAlchemy provides JSON type which works in Postgres and SQLite.
    from sqlalchemy import JSON
    products = Column(JSON, default=[])
    sentiment = Column(String, nullable=True)
    brochure_shared = Column(Boolean, default=False)
    sample_shared = Column(Boolean, default=False)
    outcomes = Column(String, nullable=True)
    follow_up = Column(String, nullable=True)
    summary = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
