import type {
  BlogArticle,
  CommitmentItem,
  FaqItem,
  HistoryMilestone,
  NetworkHub,
  OfficeLocation,
  PricingPlan,
  ServiceItem,
  ShipmentRecord,
  Testimonial,
} from '../types';

export const IMAGES = {
  heroCorridor: '/src/assets/images/hero_freight_corridor_1797091909081.jpg',
  warehouseHub: '/src/assets/images/about_logistics_hub_1797091909982.jpg',
  oceanCargo: '/src/assets/images/service_ocean_cargo_1797091908210.jpg',
  airFreight: '/src/assets/images/service_air_freight_1797091909677.jpg',
  landRail: '/src/assets/images/service_land_rail_1797091909261.jpg',
  dispatchOffice: '/src/assets/images/blog_supply_chain_1797091909340.jpg',
} as const;

export const HERO_METRICS = [
  { value: '96.4%', label: 'On-Time Delivery' },
  { value: '70+', label: 'Countries Covered' },
  { value: '417K+', label: 'Tons Cargo Handled' },
  { value: '16 Years', label: 'Freight & Coordination' },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'land-freight',
    number: '01',
    title: 'Land Freight',
    shortDesc:
      'Integrated transport and logistics solutions keeping goods moving reliably from origin to destination with efficiency and care.',
    fullDesc:
      'Full truckload (FTL) and less-than-truckload (LTL) capacity across regional and cross-border corridors. Every tractor unit reports GPS telemetry and temperature logs directly into your shipment timeline.',
    image: IMAGES.landRail,
    capabilities: ['Regional Routes', 'Flexible Capacity', 'Door-to-Door', 'Real-Time Tracking'],
    transitWindow: '1–5 Business Days',
    coverage: 'North America, EU & Intra-Asia',
    idealFor: 'Palletized industrial freight, retail replenishment, and drayage',
  },
  {
    id: 'air-freight',
    number: '02',
    title: 'Air Freight',
    shortDesc:
      'Flexible and reliable logistics connecting transport and distribution for seamless supply chain operations with greater control.',
    fullDesc:
      'Priority main-deck and belly capacity on major commercial freighter routes with pre-cleared customs brokerage, tarmac supervision, and urgent same-day uplift options.',
    image: IMAGES.airFreight,
    capabilities: ['Global Routes', 'Priority Handling', 'Fast Transit', 'Time Sensitive'],
    transitWindow: '24–72 Hours Airport-to-Door',
    coverage: '140+ International Cargo Hubs',
    idealFor: 'High-value electronics, medical equipment, and urgent production parts',
  },
  {
    id: 'ocean-freight',
    number: '03',
    title: 'Ocean Freight',
    shortDesc:
      'Container shipping on major trade lanes for high-volume freight where cost matters more than transit time.',
    fullDesc:
      'Weekly FCL and consolidated LCL sailings across Trans-Pacific, Asia–Europe, and Trans-Atlantic trade lanes with direct port-to-rail handoffs and bonded customs clearance.',
    image: IMAGES.oceanCargo,
    capabilities: ['Global Routes', 'High Volume', 'Major Trade Lanes', 'Cost Efficient'],
    transitWindow: '14–32 Days Port-to-Port',
    coverage: '70+ Countries & Deepwater Ports',
    idealFor: 'Bulk manufacturing goods, raw materials, and seasonal inventory',
  },
  {
    id: 'warehousing',
    number: '04',
    title: 'Warehousing',
    shortDesc:
      'Strategic port-adjacent storage, cross-docking, and inventory control designed to keep distribution moving without bottlenecks.',
    fullDesc:
      'High-bay bonded and ambient fulfillment centers in Seattle, Rotterdam, Singapore, and Tokyo. Real-time SKU visibility, pallet consolidation, and outbound carrier staging under one roof.',
    image: IMAGES.warehouseHub,
    capabilities: ['Secure Storage', 'Inventory Management', 'Flexible Capacity', 'Distribution Ready'],
    transitWindow: 'Same-Day Cross-Dock Release',
    coverage: '4.2M Sq Ft Bonded & Ambient Space',
    idealFor: 'Multi-channel inventory staging, kitting, and port deconsolidation',
  },
  {
    id: 'rail-freight',
    number: '05',
    title: 'Rail Freight',
    shortDesc:
      'From transportation to distribution, we deliver efficient and dependable intermodal rail corridors tailored to your schedule.',
    fullDesc:
      'Scheduled block-train and intermodal container rail linking coastal ports to inland distribution hubs with lower carbon intensity than long-haul trucking.',
    image: IMAGES.landRail,
    capabilities: ['Long Distance', 'High Volume', 'Cost Efficient', 'Reliable Transit'],
    transitWindow: '4–9 Days Continental Rail',
    coverage: 'North American & Eurasian Corridors',
    idealFor: 'Heavy industrial freight and port-to-inland container transfers',
  },
  {
    id: 'supply-chain',
    number: '06',
    title: 'Supply Chain',
    shortDesc:
      'End-to-end supply chain coordination connecting transport, storage, customs brokerage, and distribution for seamless operations.',
    fullDesc:
      'A single operational team overseeing purchase-order milestones, customs compliance, multi-modal handoffs, and exception recovery from factory floor to final receiving dock.',
    image: IMAGES.dispatchOffice,
    capabilities: ['End-to-End Supply Chain', 'Visibility', 'Integrated Operations', 'Global Network'],
    transitWindow: 'Continuous Multi-Modal Control',
    coverage: 'Global Origin-to-Destination',
    idealFor: 'Enterprise manufacturers consolidating fragmented regional vendors',
  },
];

export const NETWORK_HUBS: NetworkHub[] = [
  {
    id: 'us',
    country: 'United States',
    city: 'Seattle & Chicago',
    region: 'North America',
    portCode: 'USSEA / USORD',
    transitMetric: '97.1% schedule adherence across 34 inland corridors',
    corridors: 'Trans-Pacific ocean arrival, Class I rail to Midwest, FTL distribution',
    coordinates: { x: 20, y: 39 },
  },
  {
    id: 'brazil',
    country: 'Brazil',
    city: 'Santos & São Paulo',
    region: 'South America',
    portCode: 'BRSSZ',
    transitMetric: 'Weekly bonded FCL sailings to North America & EU',
    corridors: 'Port of Santos customs desk, Mercosur highway linehaul',
    coordinates: { x: 31, y: 67 },
  },
  {
    id: 'france',
    country: 'France',
    city: 'Paris & Le Havre',
    region: 'Western Europe',
    portCode: 'FRLEH / FRCDG',
    transitMetric: 'Next-day EU cross-border trucking & CDG air uplift',
    corridors: 'Channel & Rhine barge links, Roissy air cargo gateway',
    coordinates: { x: 49, y: 33 },
  },
  {
    id: 'congo',
    country: 'Congo',
    city: 'Pointe-Noire',
    region: 'Central Africa',
    portCode: 'CGPNR',
    transitMetric: 'Dedicated Atlantic port clearance & project cargo',
    corridors: 'Deepwater container terminal, heavy-lift inland escort',
    coordinates: { x: 53, y: 58 },
  },
  {
    id: 'china',
    country: 'China',
    city: 'Shanghai & Ningbo',
    region: 'East Asia',
    portCode: 'CNSHA / CNNGB',
    transitMetric: '14-day fast ocean loop & daily wide-body air departures',
    corridors: 'Factory pickup, export customs consolidation, Trans-Pacific lanes',
    coordinates: { x: 77, y: 40 },
  },
  {
    id: 'mongolia',
    country: 'Mongolia',
    city: 'Ulaanbaatar',
    region: 'Central Asia',
    portCode: 'MNULN',
    transitMetric: 'Direct Eurasian rail transit & overland dry-port clearance',
    corridors: 'Trans-Eurasian block rail, bonded cross-border transfers',
    coordinates: { x: 73, y: 31 },
  },
  {
    id: 'australia',
    country: 'Australia',
    city: 'Sydney & Melbourne',
    region: 'Oceania',
    portCode: 'AUSYD / AUMEL',
    transitMetric: '48-hour air express & weekly container loops from Singapore',
    corridors: 'Port Botany container drayage, interstate linehaul distribution',
    coordinates: { x: 84, y: 74 },
  },
];

export const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Request Quote',
    shortTitle: 'Request',
    summary: 'Share your shipment details and transportation requirements with our team.',
    detail: 'We review your requirements to identify the most suitable service and pricing.',
  },
  {
    number: '02',
    title: 'Schedule Pickup',
    shortTitle: 'Schedule',
    summary: 'We arrange pickup and route planning based on your preferred timeline.',
    detail: 'Our team coordinates the schedule, route, and handling requirements in advance.',
  },
  {
    number: '03',
    title: 'Track Shipment',
    shortTitle: 'Track',
    summary: 'Monitor shipment progress with real-time transportation tracking.',
    detail: 'Receive timely updates on your shipment status from pickup to destination.',
  },
  {
    number: '04',
    title: 'Safe Delivery',
    shortTitle: 'Delivery',
    summary: 'The shipment arrives safely, on time and fully accounted for.',
    detail: 'We confirm delivery and ensure your goods reach their destination as planned.',
  },
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'fast',
    name: 'Fast Plan',
    price: '$90',
    unit: '/ shipment',
    description:
      'A dependable logistics solution designed for efficient, secure, and timely transportation.',
    features: [
      'Standard transit times',
      'Shipment tracking',
      'Reliable cargo handling',
      'Flexible transportation options',
    ],
    serviceOption: 'Land freight',
  },
  {
    id: 'super-fast',
    name: 'Super Fast Plan',
    price: '$290',
    unit: '/ shipment',
    recommended: true,
    description:
      'Priority transportation designed for urgent shipments that require faster handling.',
    features: [
      'Priority shipment handling',
      'Faster transit options',
      'Enhanced shipment visibility',
      'Dedicated operational support',
    ],
    serviceOption: 'Air freight',
  },
  {
    id: 'custom',
    name: 'Customize Fast Plan',
    price: 'Custom',
    unit: '/ shipment',
    description:
      'A tailored transportation solution designed around your cargo, schedule and destination.',
    features: [
      'Customized logistics planning',
      'Flexible routing options',
      'Tailored handling requirements',
      'Dedicated logistics support',
    ],
    serviceOption: 'Supply chain',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't1',
    quote:
      'The experience feels seamless from planning to delivery. Clear communication and dependable execution make a real difference.',
    author: 'Daniel Foster',
    role: 'Supply Chain Manager',
    company: 'Northwind Industrial Supply',
  },
  {
    id: 't2',
    quote:
      'Reliable service, responsive support, and consistent delivery performance. Haultrex gives us confidence in every shipment we move.',
    author: 'Adrian Cole',
    role: 'Head of Operations',
    company: 'Cascadia Precision Hardware',
  },
  {
    id: 't3',
    quote:
      'They did not just move our shipments—they helped us improve how we manage logistics across our operations.',
    author: 'Elena Meier',
    role: 'Operations Manager',
    company: 'Verve Components GmbH',
  },
  {
    id: 't4',
    quote:
      'Haultrex gives us the visibility and consistency we need to plan shipments with confidence. Their team is responsive from pickup through delivery.',
    author: 'Sofia Laurent',
    role: 'Logistics Director',
    company: 'Atelier Maritime Lyon',
  },
  {
    id: 't5',
    quote:
      'We needed a logistics partner that could keep pace with our growing distribution needs. Haultrex has delivered reliable support at every stage.',
    author: 'Amelia Brooks',
    role: 'Logistics Manager',
    company: 'Meridian Retail Group',
  },
  {
    id: 't6',
    quote:
      'What stands out is their ability to handle complex logistics without making the process complicated. Every shipment is coordinated with care and precision.',
    author: 'Oliver Bennett',
    role: 'Operations Director',
    company: 'Harborstone Manufacturing',
  },
];

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'b1',
    slug: 'sustainable-logistics-supply-efficiency',
    category: 'Sustainability',
    date: 'September 1, 2026',
    readTime: '5 min read',
    title: 'How Sustainable Logistics Improve Supply Efficiency',
    excerpt:
      'Lower-emission routing, consolidated loads, and intermodal rail transfers cut fuel waste while tightening transit predictability.',
    featured: true,
    image: IMAGES.oceanCargo,
    author: 'Hannah Lindqvist',
    authorRole: 'Director of Network Sustainability',
    content: [
      'For years, freight buyers treated lower-emission transport as a compliance cost rather than an operational advantage. On modern lanes, the opposite holds true: empty backhauls, idling port drayage, and fragmented LTL pickups waste both diesel and schedule margin.',
      'By consolidating regional shipments into scheduled intermodal rail blocks and pairing port arrivals with pre-cleared customs windows, dispatchers eliminate wait times at terminals. Fewer stops translate directly into tighter arrival windows and lower per-pallet damage rates.',
      'Across Haultrex North American and European corridors, fleet renewal toward hybrid-electric urban vans and aerodynamic linehaul tractors reduced corridor fuel burn by 18% over 14 months while improving on-time dock arrival by 3.2 percentage points.',
    ],
  },
  {
    id: 'b2',
    slug: 'proper-freight-handling-cargo-safety',
    category: 'Freight Handling',
    date: 'July 18, 2026',
    readTime: '4 min read',
    title: 'How Proper Freight Handling Keeps Cargo Moving Safely',
    excerpt:
      'Chain-of-custody standards at transfer docks prevent claims before freight ever leaves the terminal.',
    featured: true,
    image: IMAGES.warehouseHub,
    author: 'Marcus Vance',
    authorRole: 'VP of Terminal Operations',
    content: [
      'Most transit damage does not happen on the open highway or mid-ocean—it occurs during cross-dock transfers where pallet weights, strapping tension, and moisture barriers are overlooked under time pressure.',
      'Every Haultrex facility operates with standardized load-inspection checkpoints: corner-board reinforcement for stacked cartons, shock-tilt indicators on precision machinery, and digital photo verification at every handoff.',
      'When teams treat documentation and physical packaging as a single chain-of-custody workflow, claims drop below 0.2% and customs inspectors clear containers faster.',
    ],
  },
  {
    id: 'b3',
    slug: 'building-safer-efficient-warehouse',
    category: 'Warehouse Safety',
    date: 'June 29, 2026',
    readTime: '6 min read',
    title: 'Building a Safer and More Efficient Warehouse',
    excerpt:
      'Clear aisle zoning, real-time inventory slotting, and ergonomic staging turn storage hubs into high-velocity cross-docks.',
    image: IMAGES.warehouseHub,
    author: 'Claire Deschamps',
    authorRole: 'Seattle Hub Operations Lead',
    content: [
      'Warehouse throughput slows down when fast-moving SKUs sit deep in static racking or forklift traffic crosses pedestrian packing zones. Layout geometry directly governs both safety incident rates and order turn times.',
      'In our Seattle and Singapore hubs, high-velocity freight stays within 60 meters of outbound dock doors, paired with dedicated pedestrian walkways and optical speed governors on reach trucks.',
      'The result is a facility where inbound ocean containers can be deconsolidated, palletized, and staged for regional linehaul within four hours of gate check-in.',
    ],
  },
  {
    id: 'b4',
    slug: 'choosing-right-freight-solution',
    category: 'Freight Handling',
    date: 'June 12, 2026',
    readTime: '5 min read',
    title: 'Choosing the Right Freight Solution for Your Business Needs',
    excerpt:
      'How to weigh cost per kilogram, transit urgency, and seasonal inventory buffers across ocean, air, rail, and road.',
    image: IMAGES.airFreight,
    author: 'Daniel Okonkwo',
    authorRole: 'Senior Trade Lane Strategist',
    content: [
      'Selecting a freight mode starts with working backward from your production or retail stockout threshold. Air freight costs more per kilogram, yet carrying two weeks of buffer stock in a coastal warehouse often costs more in working capital.',
      'For predictable replenishment cycles, ocean-to-rail intermodal blends low ocean container rates with scheduled inland rail arrivals. For urgent SKU gaps, splitting 10% of an order onto main-deck air cargo bridges the gap while the ocean bulk sails behind.',
      'Our planners model both landed unit cost and schedule variance before locking a route so you never overpay for speed you do not need—or get caught short on critical launches.',
    ],
  },
  {
    id: 'b5',
    slug: 'better-warehousing-improves-logistics',
    category: 'Warehouse Safety',
    date: 'May 24, 2026',
    readTime: '4 min read',
    title: 'How Better Warehousing Improve Logistics Operations',
    excerpt:
      'Port-adjacent staging eliminates detention fees and keeps regional truck schedules predictable.',
    image: IMAGES.warehouseHub,
    author: 'Claire Deschamps',
    authorRole: 'Seattle Hub Operations Lead',
    content: [
      'When ocean vessels bunch at major ports, container detention and demurrage fees escalate rapidly. Having bonded warehouse capacity within 15 miles of the berth lets importers dray containers immediately and hold cargo safely without port penalties.',
      'From there, inventory can be released by SKU into regional LTL or FTL lanes as customer orders arrive—turning static storage into an active buffer.',
    ],
  },
  {
    id: 'b6',
    slug: 'technology-transforming-logistics',
    category: 'Global Logistics',
    date: 'May 8, 2026',
    readTime: '5 min read',
    title: 'How Technology Is Transforming the Logistics Industry',
    excerpt:
      'Automated customs pre-filing and live container telematics replace opaque status spreadsheets.',
    image: IMAGES.dispatchOffice,
    author: 'Kenji Takahashi',
    authorRole: 'Head of Logistics Systems',
    content: [
      'Visibility used to mean waiting for a carrier email 24 hours after a delay happened. Today, vessel AIS feeds, port gate APIs, and ELD truck telemetry surface exceptions while there is still time to reroute.',
      'At Haultrex, automated alerts notify our dispatch desks—and your team—the moment a vessel berthing shifts or a customs hold appears, giving brokers hours or days of head start.',
    ],
  },
  {
    id: 'b7',
    slug: 'build-more-efficient-reliable-supply-chain',
    category: 'Global Logistics',
    date: 'April 19, 2026',
    readTime: '6 min read',
    title: 'How to Build a More Efficient and Reliable Supply Chain',
    excerpt:
      'Consolidating carriers and pre-auditing customs documentation removes the silent friction in cross-border lanes.',
    image: IMAGES.heroCorridor,
    author: 'Hannah Lindqvist',
    authorRole: 'Director of Network Sustainability',
    content: [
      'Every extra handoff between uncoordinated vendors introduces an information gap. When ocean, customs, warehouse, and final-mile trucking sit on separate contracts, accountability blurs whenever a container misses a cutoff.',
      'Consolidating multi-modal movements under one coordinator establishes a single manifest, unified milestone tracking, and one dispatch desk responsible from pickup to dock signature.',
    ],
  },
  {
    id: 'b8',
    slug: 'key-strategies-reducing-supply-chain-costs',
    category: 'Freight Handling',
    date: 'April 2, 2026',
    readTime: '5 min read',
    title: 'Key Strategies for Reducing Costs Across Your Supply Chain',
    excerpt:
      'Mode shifting, pallet density optimization, and proactive customs classification protect margins without slowing delivery.',
    image: IMAGES.landRail,
    author: 'Daniel Okonkwo',
    authorRole: 'Senior Trade Lane Strategist',
    content: [
      'True freight savings rarely come from squeezing spot rates alone. Re-engineering carton dimensions to fit 40-foot high-cube containers cleanly can raise cube utilization by 14% per sailing.',
      'Combined with LCL-to-FTL consolidation at regional hubs and accurate HS tariff audits prior to departure, shippers cut avoidable accessorial fees year-round.',
    ],
  },
  {
    id: 'b9',
    slug: 'future-smarter-transportation-logistics',
    category: 'Global Logistics',
    date: 'March 15, 2026',
    readTime: '5 min read',
    title: 'The Future of Smarter Transportation & Logistics Management',
    excerpt:
      'Why human dispatchers backed by predictive corridor intelligence outperform fully black-box automation.',
    image: IMAGES.dispatchOffice,
    author: 'Kenji Takahashi',
    authorRole: 'Head of Logistics Systems',
    content: [
      'Algorithms excel at flagging weather systems, port congestion trends, and rail yard dwell times early. Yet resolving a held container at customs still depends on experienced people picking up the phone and knowing the port authority.',
      'The strongest logistics networks pair live corridor telemetry with dedicated human coordinators who take ownership when conditions shift.',
    ],
  },
];

export const HISTORY_MILESTONES: HistoryMilestone[] = [
  {
    year: '2010',
    title: 'Founded with six trucks',
    description:
      'Haultrex started as a regional carrier serving manufacturers along the Pacific Northwest corridor.',
  },
  {
    year: '2014',
    title: 'First warehouse opened',
    description:
      'A 90,000 sq ft facility in Seattle brought inventory management in-house alongside transport.',
  },
  {
    year: '2018',
    title: 'Air freight and cross-border',
    description:
      'Customs brokerage and air capacity agreements extended service into Asia and Western Europe.',
  },
  {
    year: '2022',
    title: 'Live tracking platform',
    description:
      'Clients gained shipment-level visibility, delay alerts and route documentation in one place.',
  },
  {
    year: '2026',
    title: '650 people, 70 countries',
    description:
      'Fleet renewal continues with lower-emission vehicles across our global intermodal network.',
  },
];

export const COMMITMENTS: CommitmentItem[] = [
  {
    number: '01',
    title: 'Safety First',
    description:
      'Every driver, handler and warehouse operator works to documented safety and chain-of-custody protocols.',
    iconKey: 'security',
  },
  {
    number: '02',
    title: 'One team',
    description:
      'Our transport, warehouse and support teams stay aligned so every handoff is clear, coordinated and accountable.',
    iconKey: 'team',
  },
  {
    number: '03',
    title: 'Straight answers',
    description:
      'If a shipment is delayed, you hear it from us before you have to ask. No buried status pages.',
    iconKey: 'support',
  },
  {
    number: '04',
    title: 'Built to last',
    description:
      'We invest in fleet renewal, route efficiency and lower-emission options rather than the cheapest possible mile.',
    iconKey: 'fleet',
  },
  {
    number: '05',
    title: 'Keep improving',
    description:
      'We review performance, learn from every shipment and continuously improve the way we move and manage your goods.',
    iconKey: 'improve',
  },
  {
    number: '06',
    title: 'Solve it early',
    description:
      'Customs, capacity and weather risks are flagged during planning, not discovered at the border.',
    iconKey: 'plan',
  },
];

export const GLOBAL_OFFICES: OfficeLocation[] = [
  {
    region: 'North America',
    city: 'Seattle (HQ)',
    address: '427 Harborview Ave, Seattle, WA 98101, United States',
    hours: '24/7 Dispatch · Office 06:00–20:00 PST',
    phone: '+1 (800) 555-0192',
  },
  {
    region: 'Europe',
    city: 'Paris',
    address: '18 Rue Lafayette, 75009 Paris, Île-de-France, France',
    hours: 'Mon–Sat 07:00–21:00 CET',
    phone: '+33 1 86 95 44 10',
  },
  {
    region: 'Asia',
    city: 'Tokyo',
    address: '3-12 Sakura Street, Chiyoda-ku, 100-0001 Tokyo, Japan',
    hours: 'Mon–Sat 08:00–20:00 JST',
    phone: '+81 3 5555 0148',
  },
  {
    region: 'Southeast Asia',
    city: 'Singapore',
    address: '10 Changi South Lane, #03-01, Singapore 486162',
    hours: '24/7 Port & Air Desk',
    phone: '+65 6555 0184',
  },
];

export const FAQS: FaqItem[] = [
  {
    question: 'What logistics service do you provide?',
    answer:
      'We provide transportation, freight, warehousing, distribution, and supply chain solutions tailored to your operational needs.',
  },
  {
    question: 'Can you handle international shipments?',
    answer:
      'Yes. Our connected logistics network supports shipments across 70+ domestic and international destinations with integrated customs clearance.',
  },
  {
    question: 'Can logistics solutions be customized?',
    answer:
      'Yes. We tailor routes, transportation methods, special handling, and delivery windows around your cargo and production schedule.',
  },
  {
    question: 'Which freight options do you support?',
    answer:
      'We support air, ocean, rail, and land freight for domestic and international shipments worldwide across diverse routes and cargo needs.',
  },
  {
    question: 'How can I track my shipment?',
    answer:
      'Our live tracking tool provides checkpoint-by-checkpoint visibility from pickup to final delivery signature using your HTX tracking number.',
  },
  {
    question: 'How do you ensure timely delivery?',
    answer:
      'We combine careful route planning, coordinated multi-modal handoffs, real-time telematics, and proactive exception teams to keep deliveries on schedule.',
  },
];

export const INITIAL_SHIPMENTS: Record<string, ShipmentRecord> = {};

export const TRACKING_STEPS = [
  'Order created',
  'Picked up',
  'In transit',
  'Out for delivery',
  'Delivered',
];
