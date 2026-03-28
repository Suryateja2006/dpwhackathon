import os
from datetime import datetime

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./tradeguard.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def seed_data(db):
    from models import Action, Consequence, Shipment, Signal, TradeException

    existing = db.query(Shipment).count()
    if existing > 0:
        return

    shipment_1 = Shipment(
        shipment_id="SHP001",
        origin="Chennai",
        destination="Hamburg",
        cargo_type="Perishable goods",
        cargo_value_inr=24500000,
        status="exception_active",
        eta=datetime(2026, 4, 7, 12, 0, 0),
    )
    shipment_2 = Shipment(
        shipment_id="SHP002",
        origin="Mumbai",
        destination="Dubai",
        cargo_type="Industrial parts",
        cargo_value_inr=9800000,
        status="exception_active",
        eta=datetime(2026, 4, 5, 18, 0, 0),
    )
    shipment_3 = Shipment(
        shipment_id="SHP003",
        origin="Kolkata",
        destination="Singapore",
        cargo_type="Consumer electronics",
        cargo_value_inr=6700000,
        status="in_transit",
        eta=datetime(2026, 4, 4, 20, 0, 0),
    )

    db.add_all([shipment_1, shipment_2, shipment_3])
    db.flush()

    ex_1 = TradeException(
        shipment_id=shipment_1.id,
        severity="critical",
        exception_types=["Vessel Delay", "Document Mismatch"],
        time_window_hours=18,
        total_money_at_risk_inr=1785000,
        status="active",
        resolution_timeline=[
            {"hour_range": "0-2", "action": "Validate vessel movement and freeze dispatch docs"},
            {"hour_range": "2-6", "action": "Escalate corrected documents to line and broker"},
            {"hour_range": "6-12", "action": "Arrange contingency feeder slot"},
            {"hour_range": "12-18", "action": "Release customs packet and confirm revised ETA"},
        ],
    )
    ex_2 = TradeException(
        shipment_id=shipment_2.id,
        severity="medium",
        exception_types=["Customs Hold"],
        time_window_hours=26,
        total_money_at_risk_inr=420000,
        status="active",
        resolution_timeline=[
            {"hour_range": "0-2", "action": "Share customs query checklist"},
            {"hour_range": "2-6", "action": "Submit missing declarations"},
            {"hour_range": "6-12", "action": "Coordinate release slot with broker"},
            {"hour_range": "12-26", "action": "Confirm release and onward movement"},
        ],
    )
    ex_3 = TradeException(
        shipment_id=shipment_3.id,
        severity="low",
        exception_types=["Minor Weather Delay"],
        time_window_hours=12,
        total_money_at_risk_inr=115000,
        status="active",
        resolution_timeline=[
            {"hour_range": "0-2", "action": "Track weather feed updates"},
            {"hour_range": "2-6", "action": "Adjust expected berth window"},
            {"hour_range": "6-12", "action": "Confirm no cascading impact"},
        ],
    )
    db.add_all([ex_1, ex_2, ex_3])
    db.flush()

    db.add_all(
        [
            Signal(
                exception_id=ex_1.id,
                source_name="shipping_line",
                source_claim="Vessel departs Apr 3",
                trust_score=32,
                verdict="unreliable",
            ),
            Signal(
                exception_id=ex_1.id,
                source_name="ais_live",
                source_claim="Still at berth",
                trust_score=94,
                verdict="trusted",
            ),
            Signal(
                exception_id=ex_2.id,
                source_name="customs_portal",
                source_claim="Inspection pending",
                trust_score=78,
                verdict="trusted",
            ),
            Signal(
                exception_id=ex_3.id,
                source_name="weather_feed",
                source_claim="Minor rain delay",
                trust_score=81,
                verdict="trusted",
            ),
        ]
    )

    db.add_all(
        [
            Consequence(
                exception_id=ex_1.id,
                consequence_type="warehouse_idle_labor",
                description="Warehouse idle labor",
                estimated_cost_inr=35000,
            ),
            Consequence(
                exception_id=ex_1.id,
                consequence_type="cargo_spoilage_risk",
                description="Cargo spoilage risk",
                estimated_cost_inr=150000,
            ),
            Consequence(
                exception_id=ex_1.id,
                consequence_type="loc_expiry",
                description="Letter of Credit expiry",
                estimated_cost_inr=1600000,
            ),
            Consequence(
                exception_id=ex_2.id,
                consequence_type="port_storage",
                description="Extra port storage and handling",
                estimated_cost_inr=120000,
            ),
            Consequence(
                exception_id=ex_3.id,
                consequence_type="minor_delay_penalty",
                description="Minor delay penalty",
                estimated_cost_inr=115000,
            ),
        ]
    )

    db.add_all(
        [
            Action(
                exception_id=ex_1.id,
                stakeholder_type="forwarder",
                action_steps=[
                    "Confirm revised carrier cutoff.",
                    "Reserve backup feeder slot.",
                    "Broadcast revised ETA.",
                ],
                urgency_hours=2,
                draft_document_text="Forwarder draft action message for SHP001.",
            ),
            Action(
                exception_id=ex_1.id,
                stakeholder_type="exporter",
                action_steps=[
                    "Correct bill of lading details.",
                    "Upload revised packing list.",
                ],
                urgency_hours=4,
                draft_document_text="Exporter draft note for SHP001.",
            ),
            Action(
                exception_id=ex_1.id,
                stakeholder_type="importer",
                action_steps=[
                    "Re-sequence warehouse labor.",
                    "Approve alternate trucking slot.",
                ],
                urgency_hours=6,
                draft_document_text="Importer draft note for SHP001.",
            ),
            Action(
                exception_id=ex_1.id,
                stakeholder_type="customs_broker",
                action_steps=[
                    "Pre-clear corrected documents.",
                    "Hold filing until carrier confirmation.",
                ],
                urgency_hours=3,
                draft_document_text="Customs broker draft note for SHP001.",
            ),
            Action(
                exception_id=ex_2.id,
                stakeholder_type="customs_broker",
                action_steps=["Respond to customs query", "Attach additional declarations"],
                urgency_hours=5,
                draft_document_text="Customs response draft for SHP002.",
            ),
            Action(
                exception_id=ex_3.id,
                stakeholder_type="forwarder",
                action_steps=["Monitor weather lane", "Update ETA every 2 hours"],
                urgency_hours=6,
                draft_document_text="Weather watch draft for SHP003.",
            ),
        ]
    )

    db.commit()


def init_db():
    from models import Action, Consequence, Shipment, Signal, TradeException

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()
