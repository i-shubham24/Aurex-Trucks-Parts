// Curated sources and related Aurex pages for the editorial URLs flagged by the SEO audit.
const LOAD_RESTRAINT = {
  label: "NHVR Load Restraint Guide",
  href: "https://www.nhvr.gov.au/safety-accreditation-compliance/vehicle-standards-and-modifications/load-restraint-guide",
  external: true,
};
const AUSTRALIAN_DESIGN_RULES = {
  label: "Australian Design Rules from the Department of Infrastructure",
  href: "https://www.infrastructure.gov.au/infrastructure-transport-vehicles/vehicles/vehicle-design-regulation/australian-design-rules",
  external: true,
};
const ASSDA_TECHNICAL_ADVICE = {
  label: "ASSDA stainless steel technical advice service",
  href: "https://www.assda.asn.au/technical-hotline",
  external: true,
};
const SAFE_WORK_MANUAL_TASKS = {
  label: "Safe Work Australia's hazardous manual tasks guidance",
  href: "https://www.safeworkaustralia.gov.au/safety-topic/hazards/hazardous-manual-tasks",
  external: true,
};
const NTC_LOAD_RESTRAINT = {
  label: "National Transport Commission Load Restraint Guide",
  href: "https://www.ntc.gov.au/codes-and-guidelines/load-restraint-guide",
  external: true,
};
const VSB12 = {
  label: "NHVR Vehicle Standards Bulletin 12 (VSB 12)",
  href: "https://www.nhvr.gov.au/files/media/document/815/202511-0849-vsb12-national-code-of-practice-rear-marking-plates-v2-3.pdf",
  external: true,
};

export const EDITORIAL_REFERENCES = {
  "stainless-hinges-paddle-latches": [
    { label: "Truck and trailer door hardware fitment guide", href: "/guides/truck-trailer-door-hardware" },
    { label: "Truck and trailer hinges", href: "/shop/trailer-parts/hinges" },
    ASSDA_TECHNICAL_ADVICE,
    LOAD_RESTRAINT,
  ],
  "tail-lifts-land-in-vic": [
    { label: "How to choose a tail lift", href: "/guides/choosing-a-tail-lift" },
    { label: "Hydraulic 2T aluminium tail lift specifications", href: "/product/hydraulic-tail-lift-2t-aluminium-w2450xh2200-24v" },
    AUSTRALIAN_DESIGN_RULES,
  ],
  "toolbox-door-hardware-refresh": [
    { label: "Truck tool boxes and latches guide", href: "/guides/truck-toolboxes-latches-wheel-nut-accessories" },
    { label: "Truck and trailer door hardware fitment guide", href: "/guides/truck-trailer-door-hardware" },
    ASSDA_TECHNICAL_ADVICE,
  ],
  "tracks-caps-fittings-explained": [
    { label: "Cargo track profiles and restraint fittings", href: "/guides/cargo-track-e-track-f-track-q-track-guide" },
    { label: "Truck and trailer cargo tracks", href: "/shop/trailer-parts/tracks" },
    LOAD_RESTRAINT,
  ],
  "adr-84-side-guards-lateral-protection": [
    { label: "Side guard rails and fitment components", href: "/shop/trailer-parts/side-guards" },
    { label: "Aluminium side guard rail system", href: "/product/side-guard-lateral-protection-system-3500mm-pair" },
    AUSTRALIAN_DESIGN_RULES,
    { label: "Rear marking plates: which ones your truck or trailer needs (VSB 12)", href: "/guides/rear-marking-plates-vsb12" },
  ],
  "cargo-track-e-track-f-track-q-track-guide": [
    { label: "Truck and trailer cargo tracks", href: "/shop/trailer-parts/tracks" },
    { label: "Cargo control fittings and restraint equipment", href: "/shop/trailer-parts/cargo-control" },
    LOAD_RESTRAINT,
    SAFE_WORK_MANUAL_TASKS,
    NTC_LOAD_RESTRAINT,
    { label: "Curtainsider hardware and side gates guide", href: "/guides/curtainsider-tautliner-gates-tensioners-guide" },
  ],
  "choosing-a-tail-lift": [
    { label: "Hydraulic 2T aluminium tail lift specifications", href: "/product/hydraulic-tail-lift-2t-aluminium-w2450xh2200-24v" },
    { label: "Hydraulic 3T steel tail lift specifications", href: "/product/hydraulic-tail-lift-3t-steel-w2450xh2600-24v" },
    AUSTRALIAN_DESIGN_RULES,
  ],
  "curtainsider-tautliner-gates-tensioners-guide": [
    { label: "Curtainsider tensioners and gate hardware", href: "/shop/trailer-parts/curtain-gear" },
    { label: "Cargo track profiles and restraint fittings", href: "/guides/cargo-track-e-track-f-track-q-track-guide" },
    LOAD_RESTRAINT,
    NTC_LOAD_RESTRAINT,
    { label: "Truck and trailer door hardware explained", href: "/guides/truck-trailer-door-hardware" },
  ],
  "frp-honeycomb-vs-plywood-vs-xps-panels": [
    { label: "FRP honeycomb truck body panels", href: "/shop/accessories/frp-honeycomb-panels" },
    { label: "FRP plywood truck body panels", href: "/shop/accessories/frp-plywood-panels" },
    LOAD_RESTRAINT,
  ],
  "rear-marking-plates-vsb12": [
    { label: "Rear marking plates and heavy vehicle signage", href: "/shop/trailer-parts/safety-signage-marker-plates" },
    { label: "Category 615 rear marking plates", href: "/product/3m-class-1-reflective-sign-with-aluminium-plate-615a-600x150mm-left" },
    VSB12,
    AUSTRALIAN_DESIGN_RULES,
    { label: "Side guards and lateral protection (ADR 106/00)", href: "/guides/adr-84-side-guards-lateral-protection" },
  ],
  "tipper-tailgate-hinges-grain-locks-guide": [
    { label: "Tipper body hardware and tailgate fittings", href: "/shop/trailer-parts/tipper-hardware" },
    { label: "Cargo track profiles and restraint fittings", href: "/guides/cargo-track-e-track-f-track-q-track-guide" },
    LOAD_RESTRAINT,
    AUSTRALIAN_DESIGN_RULES,
  ],
  "over-centre-latches-ute-tray-guide": [
    { label: "Heavy-duty over-centre latch specifications", href: "/product/over-centre-latch-fastener-heavy-duty" },
    { label: "All trailer & ute tray latches", href: "/shop/trailer-parts/latches" },
    { label: "Truck tool boxes and latches guide", href: "/guides/truck-toolboxes-latches-wheel-nut-accessories" },
    SAFE_WORK_MANUAL_TASKS,
  ],
  "truck-toolboxes-latches-wheel-nut-accessories": [
    { label: "Steel truck toolbox specifications", href: "/product/steel-tool-box-1200x450x400" },
    { label: "Truck accessories and hardware", href: "/shop/accessories" },
    ASSDA_TECHNICAL_ADVICE,
    SAFE_WORK_MANUAL_TASKS,
  ],
  "truck-trailer-door-hardware": [
    { label: "Truck and trailer door gear", href: "/shop/trailer-parts/door-gear" },
    { label: "Truck and trailer hinges", href: "/shop/trailer-parts/hinges" },
    ASSDA_TECHNICAL_ADVICE,
    { label: "Curtainsider hardware: tensioners, rollers, sliding posts and side gates", href: "/guides/curtainsider-tautliner-gates-tensioners-guide" },
  ],
};
