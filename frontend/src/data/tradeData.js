export const shipments = [
  {
    id: 'TG-CHH-4901',
    route: 'Chennai -> Hamburg',
    status: 'Critical',
    eta: 'Apr 07, 2026',
    exception: 'Vessel Delay + Document Mismatch',
    severity: 'critical',
    timeToAct: 'Act within 18 hours',
    moneyAtRisk: 1785000,
    trustScores: [
      {
        source: 'Shipping Line',
        claim: 'Departs Apr 3',
        score: 32,
        verdict: 'Unreliable',
      },
      {
        source: 'AIS Live Feed',
        claim: 'Still at berth',
        score: 94,
        verdict: 'Trusted',
      },
      {
        source: 'Port Weather Feed',
        claim: 'High swell warning until Apr 4',
        score: 87,
        verdict: 'Trusted',
      },
    ],
    signals: [
      { label: 'Vessel delay detected at origin port', severity: 'critical' },
      { label: 'Bill of lading number mismatch', severity: 'critical' },
      { label: 'Weather alert: high swell in Bay of Bengal', severity: 'medium' },
      { label: 'Potential customs hold at destination', severity: 'medium' },
    ],
    consequences: [
      { item: 'Warehouse idle labor', cost: 35000 },
      { item: 'Cargo spoilage risk', cost: 150000 },
      { item: 'Letter of Credit expiry', cost: 1600000 },
    ],
    timeline: [
      { stage: 'Hour 0-2', action: 'Validate vessel movement and freeze dispatch docs' },
      { stage: 'Hour 2-6', action: 'Escalate corrected documents to line and broker' },
      { stage: 'Hour 6-12', action: 'Arrange contingency feeder slot for reroute' },
      { stage: 'Hour 12-18', action: 'Release final customs packet and confirm buyer ETA' },
    ],
    stakeholderPlans: {
      'Freight Forwarder': {
        urgency: 'Do in next 2 hours',
        steps: [
          'Confirm revised vessel cutoff with carrier desk.',
          'Reserve backup feeder service to Hamburg via Colombo.',
          'Share updated sailing plan to exporter and importer.',
        ],
      },
      Exporter: {
        urgency: 'Do in next 4 hours',
        steps: [
          'Correct bill of lading details and regenerate packing list.',
          'Upload updated trade documents to shared compliance folder.',
          'Issue revised dispatch advice to importer.',
        ],
      },
      Importer: {
        urgency: 'Do in next 6 hours',
        steps: [
          'Inform warehouse team of revised cargo arrival band.',
          'Re-sequence unloading labor for delayed vessel window.',
          'Approve alternate inland trucking slot.',
        ],
      },
      'Customs Broker': {
        urgency: 'Do in next 3 hours',
        steps: [
          'Pre-clear corrected documents with customs duty desk.',
          'Flag high-priority handling due to perishable cargo.',
          'Hold declaration release until final carrier confirmation.',
        ],
      },
    },
    draftDocument: `Subject: Urgent Action Required - Shipment TG-CHH-4901\n\nDear Stakeholder,\n\nException Intelligence Layer has identified a high-risk disruption on TG-CHH-4901 (Chennai -> Hamburg): vessel delay combined with document mismatch.\n\nRequired actions:\n1) Validate corrected bill of lading and packing list.\n2) Confirm alternate vessel/feeder plan.\n3) Share revised ETA with all stakeholders.\n\nPlease execute within the stated urgency window and confirm completion in this thread.\n\nRegards,\nTradeGuard AI Control Tower`,
  },
  {
    id: 'TG-BOM-7762',
    route: 'Mumbai -> Dubai',
    status: 'Medium Risk',
    eta: 'Apr 05, 2026',
    exception: 'Customs Hold',
    severity: 'medium',
    timeToAct: 'Act within 26 hours',
    moneyAtRisk: 420000,
  },
  {
    id: 'TG-CCU-3158',
    route: 'Kolkata -> Singapore',
    status: 'On Watch',
    eta: 'Apr 04, 2026',
    exception: 'Minor Weather Delay',
    severity: 'low',
    timeToAct: 'Monitor for next 12 hours',
    moneyAtRisk: 115000,
  },
]

export const summaryStats = {
  activeShipments: shipments.length,
  activeExceptions: shipments.filter((item) => item.severity !== 'low').length,
  moneyAtRisk: shipments.reduce((total, item) => total + item.moneyAtRisk, 0),
  resolvedToday: 7,
}

export const riskTrend = [
  { day: 'Mon', risk: 18 },
  { day: 'Tue', risk: 22 },
  { day: 'Wed', risk: 29 },
  { day: 'Thu', risk: 21 },
  { day: 'Fri', risk: 16 },
]
