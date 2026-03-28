from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy import JSON as SQLJSON
from sqlalchemy.orm import relationship

from database import Base


class Shipment(Base):
    __tablename__ = "shipments"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(String, unique=True, index=True, nullable=False)
    origin = Column(String, nullable=False)
    destination = Column(String, nullable=False)
    cargo_type = Column(String, nullable=False)
    cargo_value_inr = Column(Float, nullable=False)
    status = Column(String, default="in_transit", nullable=False)
    eta = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    exceptions = relationship("TradeException", back_populates="shipment", cascade="all, delete-orphan")


class TradeException(Base):
    __tablename__ = "exceptions"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(Integer, ForeignKey("shipments.id"), nullable=False, index=True)
    severity = Column(String, nullable=False)
    exception_types = Column(SQLJSON, nullable=False, default=list)
    time_window_hours = Column(Integer, nullable=False)
    total_money_at_risk_inr = Column(Float, nullable=False)
    status = Column(String, default="active", nullable=False)
    resolution_timeline = Column(SQLJSON, nullable=False, default=list)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    resolved_at = Column(DateTime, nullable=True)

    shipment = relationship("Shipment", back_populates="exceptions")
    signals = relationship("Signal", back_populates="exception", cascade="all, delete-orphan")
    consequences = relationship("Consequence", back_populates="exception", cascade="all, delete-orphan")
    actions = relationship("Action", back_populates="exception", cascade="all, delete-orphan")


class Signal(Base):
    __tablename__ = "signals"

    id = Column(Integer, primary_key=True, index=True)
    exception_id = Column(Integer, ForeignKey("exceptions.id"), nullable=False, index=True)
    source_name = Column(String, nullable=False)
    source_claim = Column(Text, nullable=False)
    trust_score = Column(Integer, nullable=False)
    verdict = Column(String, nullable=False)

    exception = relationship("TradeException", back_populates="signals")


class Consequence(Base):
    __tablename__ = "consequences"

    id = Column(Integer, primary_key=True, index=True)
    exception_id = Column(Integer, ForeignKey("exceptions.id"), nullable=False, index=True)
    consequence_type = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    estimated_cost_inr = Column(Float, nullable=False)

    exception = relationship("TradeException", back_populates="consequences")


class Action(Base):
    __tablename__ = "actions"

    id = Column(Integer, primary_key=True, index=True)
    exception_id = Column(Integer, ForeignKey("exceptions.id"), nullable=False, index=True)
    stakeholder_type = Column(String, nullable=False)
    action_steps = Column(SQLJSON, nullable=False, default=list)
    urgency_hours = Column(Integer, nullable=False)
    draft_document_text = Column(Text, nullable=False)

    exception = relationship("TradeException", back_populates="actions")
