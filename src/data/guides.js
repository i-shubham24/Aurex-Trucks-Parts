// Lightweight guide metadata for navigation, listings and the shared page shell.
export const EXPANDED_GUIDE_SLUGS = new Set([
  "cargo-track-e-track-f-track-q-track-guide",
  "curtainsider-tautliner-gates-tensioners-guide",
  "tipper-tailgate-hinges-grain-locks-guide",
  "truck-toolboxes-latches-wheel-nut-accessories",
]);

export const GUIDES = [
  {
    slug: "rear-marking-plates-vsb12",
    title: "Rear Marking Plates: Which Ones Your Truck or Trailer Needs (VSB 12)",
    metaTitle: "Rear Marking Plates: What Your Truck Needs (VSB 12)",
    description: "Which vehicles need rear marking plates, what Categories 33, 34A/B, 41, 81, 615 and 161 mean, where they mount, and the 7.5m DO NOT OVERTAKE rule.",
    updated: "2026-10-28",
    category: "trailer-parts",
    sub: "safety-signage-marker-plates",
  },
  {
    slug: "truck-trailer-door-hardware",
    title: "Truck & Trailer Door Hardware Explained: Door Gear, Locks, Hinges and Seals",
    metaTitle: "Truck & Trailer Door Hardware: Gear, Locks, Hinges, Seals",
    description: "How cam door gear, paddle locks, strap hinges, door retainers and door seals work on truck and trailer bodies, and how to measure for replacements.",
    updated: "2026-10-28",
    category: "trailer-parts",
    sub: "door-gear",
  },
  {
    slug: "frp-honeycomb-vs-plywood-vs-xps-panels",
    title: "FRP Honeycomb vs FRP Plywood vs XPS Insulated Panels for Truck Bodies",
    metaTitle: "FRP Honeycomb vs Plywood vs XPS Truck Body Panels",
    description: "How FRP honeycomb, FRP plywood and XPS insulated panels differ, and which suits dry freight walls, heavy-duty doors or refrigerated bodies.",
    updated: "2026-10-28",
    category: "accessories",
    sub: "frp-honeycomb-panels",
  },
  {
    slug: "choosing-a-tail-lift",
    title: "How to Choose a Tail Lift: Capacity, Platform and Power",
    description: "Choosing a truck tail lift: 1.5T vs 2T vs 3T capacity, what the load centre means, platform sizes, 24V power, and what to send for an accurate quote.",
    updated: "2026-10-28",
    category: "tail-lifts",
    sub: null,
  },
  {
    slug: "adr-84-side-guards-lateral-protection",
    title: "ADR 84/00 Side Guards & Lateral Protection for Australian Trucks",
    metaTitle: "ADR 84/00 Side Guards & Protection Guide",
    description: "How to spec aluminium lateral protection rails (3500mm vs 6500mm), 735mm adjustable brackets, 90-degree corner joints and safety end caps.",
    updated: "2026-12-01",
    category: "trailer-parts",
    sub: "Side Guards",
  },
  {
    slug: "cargo-track-e-track-f-track-q-track-guide",
    title: "Cargo Track Guide: E-Track, F-Track, I-Track vs Q-Track & Restraints",
    metaTitle: "Cargo Track Guide: E, F, I vs Q-Track",
    description: "Tell E-track, F-track, I-track, O-track and stainless Q-track apart, choose compatible webbing end fittings, shoring bars, recessed D-rings and nylon end caps.",
    updated: "2026-12-01",
    category: "trailer-parts",
    sub: "Tracks",
  },
  {
    slug: "tipper-tailgate-hinges-grain-locks-guide",
    title: "Tipper Body Hardware: Grain Locks, Gudgeon Hinges & Access Ladders",
    metaTitle: "Tipper Hardware: Grain Locks & Hinges",
    description: "How to pick 25mm tipper gudgeon hinges, steel vs aluminium grain tailgate locks, 400mm alloy grain doors and slide-out underbody step ladders.",
    updated: "2026-12-01",
    category: "trailer-parts",
    sub: "Tipper Hardware",
  },
  {
    slug: "curtainsider-tautliner-gates-tensioners-guide",
    title: "Curtainsider Hardware: Tensioners, Rollers, Sliding Posts & Side Gates",
    metaTitle: "Curtainsider Hardware & Side Gates Guide",
    description: "Practical guide to HT-01/HT-02 left and right curtain tensioners, pelmet rollers, sliding post bases, 1220x1500mm side gates and 4-inch gate pockets.",
    updated: "2026-12-01",
    category: "trailer-parts",
    sub: "Curtain Gear",
  },
  {
    slug: "truck-toolboxes-latches-wheel-nut-accessories",
    title: "Truck Tool Boxes, Paddle Locks, Draw Latches & Wheel Nut Care",
    metaTitle: "Truck Tool Boxes, Latches & Wheel Care",
    description: "How to outfit ute trays and truck chassis with 1200mm steel tool boxes, flush paddle locks, over-centre latches, D-buffers and 32/33mm wheel nut covers.",
    updated: "2026-12-01",
    category: "accessories",
    sub: "Tool Boxes",
  },
];

export const GUIDE_TABLE_CAPTIONS = {
  "adr-84-side-guards-lateral-protection": "Basis: ADR 84/00 scope and Aurex Campbellfield component specifications. Confirm vehicle applicability with the bodybuilder.",
  "cargo-track-e-track-f-track-q-track-guide": "Basis: Aurex Campbellfield track and fitting specifications. Confirm track compatibility against the vehicle's load restraint plan.",
  "choosing-a-tail-lift": "Basis: Aurex Campbellfield tail lift range and published capacity, platform and voltage specifications. Confirm model-specific details before ordering.",
  "frp-honeycomb-vs-plywood-vs-xps-panels": "Basis: Aurex Campbellfield panel dimensions and core descriptions.",
  "rear-marking-plates-vsb12": "Basis: NHVR Vehicle Standards Bulletin 12 (VSB 12), Version 2.3, November 2025.",
};

export const guideFor = (slug) => GUIDES.find((guide) => guide.slug === slug) || null;
