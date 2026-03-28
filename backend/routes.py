from datetime import datetime, time
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from ai_engine import generate_exception_intelligence
from database import get_db
from models import Action, Consequence, Shipment, Signal, TradeException

router = APIRouter()


class InputSignal(BaseModel):
    source: str
    claim: str
    raw_data: Dict[str, Any] = Field(default_factory=dict)


class DetectExceptionRequest(BaseModel):
    shipment_id: str
    signals: List[InputSignal]


def _serialize_exception(exception: TradeException) -> Dict[str, Any]:
    return {
        "id": exception.id,
        "shipment_id": exception.shipment.shipment_id if exception.shipment else None,
        "severity": exception.severity,
        "exception_types": exception.exception_types,
        "time_window_hours": exception.time_window_hours,
        "total_money_at_risk_inr": exception.total_money_at_risk_inr,
        "status": exception.status,
        "created_at": exception.created_at.isoformat() if exception.created_at else None,
        "signals": [
            {
                "id": s.id,
                "source_name": s.source_name,
                "source_claim": s.source_claim,
                "trust_score": s.trust_score,
                "verdict": s.verdict,
            }
            for s in exception.signals
        ],
        "consequences": [
            {
                "id": c.id,
                "consequence_type": c.consequence_type,
                "description": c.description,
                "estimated_cost_inr": c.estimated_cost_inr,
            }
            for c in exception.consequences
        ],
        "actions": [
            {
                "id": a.id,
                "stakeholder_type": a.stakeholder_type,
                "action_steps": a.action_steps,
                "urgency_hours": a.urgency_hours,
                "draft_document_text": a.draft_document_text,
            }
            for a in exception.actions
        ],
        "resolution_timeline": exception.resolution_timeline or [],
    }


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/shipments")
def get_shipments(db: Session = Depends(get_db)):
    shipments = (
        db.query(Shipment)
        .options(joinedload(Shipment.exceptions))
        .order_by(Shipment.created_at.desc())
        .all()
    )

    result = []
    for shipment in shipments:
        active_ex = next((ex for ex in shipment.exceptions if ex.status == "active"), None)
        result.append(
            {
                "shipment_id": shipment.shipment_id,
                "origin": shipment.origin,
                "destination": shipment.destination,
                "cargo_type": shipment.cargo_type,
                "cargo_value_inr": shipment.cargo_value_inr,
                "status": shipment.status,
                "eta": shipment.eta.isoformat() if shipment.eta else None,
                "active_exception_summary": (
                    {
                        "exception_id": active_ex.id,
                        "severity": active_ex.severity,
                        "exception_types": active_ex.exception_types,
                        "total_money_at_risk_inr": active_ex.total_money_at_risk_inr,
                        "status": active_ex.status,
                    }
                    if active_ex
                    else None
                ),
            }
        )
    return result


@router.get("/shipments/{shipment_id}")
def get_shipment_by_shipment_id(shipment_id: str, db: Session = Depends(get_db)):
    shipment = (
        db.query(Shipment)
        .options(
            joinedload(Shipment.exceptions).joinedload(TradeException.signals),
            joinedload(Shipment.exceptions).joinedload(TradeException.consequences),
            joinedload(Shipment.exceptions).joinedload(TradeException.actions),
        )
        .filter(Shipment.shipment_id == shipment_id)
        .first()
    )
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")

    return {
        "shipment_id": shipment.shipment_id,
        "origin": shipment.origin,
        "destination": shipment.destination,
        "cargo_type": shipment.cargo_type,
        "cargo_value_inr": shipment.cargo_value_inr,
        "status": shipment.status,
        "eta": shipment.eta.isoformat() if shipment.eta else None,
        "created_at": shipment.created_at.isoformat() if shipment.created_at else None,
        "exceptions": [_serialize_exception(ex) for ex in shipment.exceptions],
    }


@router.get("/exceptions")
def get_active_exceptions(db: Session = Depends(get_db)):
    exceptions = (
        db.query(TradeException)
        .options(joinedload(TradeException.shipment))
        .filter(TradeException.status == "active")
        .order_by(TradeException.created_at.desc())
        .all()
    )

    return [
        {
            "exception_id": ex.id,
            "shipment_id": ex.shipment.shipment_id if ex.shipment else None,
            "severity": ex.severity,
            "exception_types": ex.exception_types,
            "total_money_at_risk_inr": ex.total_money_at_risk_inr,
            "time_window_hours": ex.time_window_hours,
            "status": ex.status,
            "created_at": ex.created_at.isoformat() if ex.created_at else None,
        }
        for ex in exceptions
    ]


@router.get("/exceptions/{exception_id}")
def get_exception_by_id(exception_id: int, db: Session = Depends(get_db)):
    exception = (
        db.query(TradeException)
        .options(
            joinedload(TradeException.shipment),
            joinedload(TradeException.signals),
            joinedload(TradeException.consequences),
            joinedload(TradeException.actions),
        )
        .filter(TradeException.id == exception_id)
        .first()
    )
    if not exception:
        raise HTTPException(status_code=404, detail="Exception not found")
    return _serialize_exception(exception)


@router.post("/exceptions/detect")
def detect_exception(payload: DetectExceptionRequest, db: Session = Depends(get_db)):
    shipment = db.query(Shipment).filter(Shipment.shipment_id == payload.shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")

    ai_result = generate_exception_intelligence(
        shipment_id=payload.shipment_id,
        signals=[signal.model_dump() for signal in payload.signals],
    )

    new_exception = TradeException(
        shipment_id=shipment.id,
        severity=ai_result["severity"],
        exception_types=ai_result["exception_types"],
        time_window_hours=int(ai_result["time_window_hours"]),
        total_money_at_risk_inr=float(ai_result["total_money_at_risk"]),
        status="active",
        resolution_timeline=ai_result.get("resolution_timeline", []),
    )
    db.add(new_exception)
    db.flush()

    signal_claim_map = {s.source: s.claim for s in payload.signals}
    for item in ai_result.get("trust_scores", []):
        db.add(
            Signal(
                exception_id=new_exception.id,
                source_name=item.get("source", "unknown"),
                source_claim=signal_claim_map.get(item.get("source", "unknown"), ""),
                trust_score=int(item.get("score", 50)),
                verdict=item.get("verdict", "uncertain"),
            )
        )

    for item in ai_result.get("consequences", []):
        db.add(
            Consequence(
                exception_id=new_exception.id,
                consequence_type=item.get("type", "unspecified"),
                description=item.get("description", ""),
                estimated_cost_inr=float(item.get("cost_inr", 0)),
            )
        )

    actions = ai_result.get("actions", {})
    stakeholder_map = {
        "freight_forwarder": "forwarder",
        "exporter": "exporter",
        "importer": "importer",
        "customs_broker": "customs_broker",
    }
    for key, stakeholder_type in stakeholder_map.items():
        action_data = actions.get(key, {})
        db.add(
            Action(
                exception_id=new_exception.id,
                stakeholder_type=stakeholder_type,
                action_steps=action_data.get("steps", []),
                urgency_hours=int(action_data.get("urgency_hours", 6)),
                draft_document_text=action_data.get("draft_document", ""),
            )
        )

    shipment.status = "exception_active"
    db.commit()

    saved_exception = (
        db.query(TradeException)
        .options(
            joinedload(TradeException.shipment),
            joinedload(TradeException.signals),
            joinedload(TradeException.consequences),
            joinedload(TradeException.actions),
        )
        .filter(TradeException.id == new_exception.id)
        .first()
    )
    return _serialize_exception(saved_exception)


@router.post("/exceptions/{exception_id}/resolve")
def resolve_exception(exception_id: int, db: Session = Depends(get_db)):
    exception = db.query(TradeException).filter(TradeException.id == exception_id).first()
    if not exception:
        raise HTTPException(status_code=404, detail="Exception not found")

    exception.status = "resolved"
    exception.resolved_at = datetime.utcnow()

    active_for_shipment = (
        db.query(TradeException)
        .filter(TradeException.shipment_id == exception.shipment_id, TradeException.status == "active")
        .count()
    )
    shipment = db.query(Shipment).filter(Shipment.id == exception.shipment_id).first()
    if shipment:
        shipment.status = "in_transit" if active_for_shipment == 0 else "exception_active"

    db.commit()

    return {
        "message": "Exception marked as resolved",
        "exception_id": exception.id,
        "shipment_status": shipment.status if shipment else None,
    }


@router.get("/dashboard/summary")
def dashboard_summary(db: Session = Depends(get_db)):
    active_shipments = db.query(Shipment).filter(Shipment.status != "resolved").count()
    active_exceptions = db.query(TradeException).filter(TradeException.status == "active").count()

    total_money_at_risk = (
        db.query(func.coalesce(func.sum(TradeException.total_money_at_risk_inr), 0))
        .filter(TradeException.status == "active")
        .scalar()
    )

    today_start = datetime.combine(datetime.utcnow().date(), time.min)
    resolved_today = (
        db.query(TradeException)
        .filter(TradeException.status == "resolved", TradeException.resolved_at >= today_start)
        .count()
    )

    return {
        "total_active_shipments": active_shipments,
        "total_active_exceptions": active_exceptions,
        "total_money_at_risk_inr": float(total_money_at_risk or 0),
        "exceptions_resolved_today": resolved_today,
    }
