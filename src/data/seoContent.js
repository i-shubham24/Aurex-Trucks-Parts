/* Landing-page copy for categories and sub-categories (/shop/:category/:type).
   Facts come from the catalogue (product names, sizes and fitment notes), the counter FAQ and, for signage,
   the NHVR's VSB 12. Don't add certification or compliance claims here without a document to back them.
   Plain JS: imported by the app, src/seo/meta.js and scripts/prerender.js. */

/* URL slug for a sub-category name, e.g. "Safety Signage & Marker Plates" -> "safety-signage-marker-plates".
   Keep in step with subSlug() in truck-parts-api/src/controllers/sitemapController.js. */
export const subSlug = (name) =>
  String(name || "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* Homepage H1 and overview section; "{address}" is replaced with the trade counter address. */
export const HOME_CONTENT = {
  h1: "Truck & Trailer Parts Australia · Tail Lifts & Fleet Spares",
  heading: "Heavy-Duty Truck & Trailer Parts Supplied Australia-Wide",
  paragraphs: [
    "Aurex Truck Parts supplies commercial transport fleets, bodybuilders, workshops and owner-drivers right across Australia with stocked trailer hardware, cargo restraint gear, composite body panels and hydraulic tail lifts.",
    "Order online for daily express dispatch from our Campbellfield VIC hub to Sydney, Brisbane, Adelaide, Perth and regional freight corridors at flat $18 standard road freight, or collect fast from our Melbourne counter at {address}.",
  ],
  subsections: [
    {
      title: "Commercial Truck & Trailer Hardware Nationwide",
      content: "We stock over 120 active trailer and truck body lines built for tough Australian highway conditions: 22mm, 27mm and 34mm door cam lock gear, forged weld-on and bolt-on strap hinges, 304 stainless washdown hardware, recessed flush paddle locks, PVC and EPDM perimeter door seals, 3-way tipper hardware, aluminium body extrusions and heavy steel toolboxes.",
    },
    {
      title: "Cargo Restraint, Composite Panels & Statutory Vehicle Signage",
      content: "Outfit pantechs, tautliners and tippers with structural F-track, E-track, I-track, O-track and stainless Q-track cargo systems alongside load-rated webbing fittings, shoring bars, recessed 2T lashing rings and 3500mm/6500mm ADR 84/00 lateral side guards. All Class 1 3M rear marker plates (Cat 33, 34, 41, 615), LONG VEHICLE / ROAD TRAIN / OVERSIZE signs and ADG 15-flip dangerous goods placards meet Australian NHVR and VSB 12 requirements.",
    },
    {
      title: "Hydraulic Cantilever Tail Lifts & Power Packs",
      content: "Matched to Australian fleet chassis and payloads, our 24V aluminium cantilever tail lifts (1.5T and 2.0T) and 3.0T hot-dip galvanized steel units feature four-cylinder geometry, hose-burst safety valves and full ADR 84/00 & AS/NZS 1418.8 compliance, backed by 12V 2.2kW replacement hydraulic power units.",
    },
    {
      title: "Fast Interstate Freight & 4-Hour Melbourne Click & Collect",
      content: "Stocked hardware ordered before 2:00 PM AEST dispatches the same business day. Standard flat $18 road freight reaches metro Sydney, Brisbane and Adelaide in 1 to 2 business days and Perth or regional hubs within 2 to 5 business days, alongside free 4-hour Click & Collect for Melbourne and Victorian workshops.",
    },
  ],
  // [label, path, part number whose photo the homepage tile shows]; links without a photo render as buttons.
  links: [
    ["Door gear & cam locks", "/shop/trailer-parts/door-gear", "ATP-TP-01"],
    ["Hinges", "/shop/trailer-parts/hinges", "ATP-TP-04"],
    ["Door hardware", "/shop/trailer-parts/door-hardware", "ATP-TP-65"],
    ["Door seals", "/shop/trailer-parts/door-seals", "ATP-TP-34"],
    ["Cargo tracks", "/shop/trailer-parts/tracks", "ATP-TP-54"],
    ["Tipper hardware", "/shop/trailer-parts/tipper-hardware", "ATP-TP-97"],
    ["Side guards", "/shop/trailer-parts/side-guards", "ATP-TP-83"],
    ["Corner caps", "/shop/trailer-parts/corner-caps", "ATP-TP-96"],
    ["Steel tool boxes", "/shop/accessories/tool-boxes", "ATP-ACC-02"],
    ["FRP honeycomb panels", "/shop/accessories/frp-honeycomb-panels", "ATP-ACC-06"],
    ["Tail lifts", "/shop/tail-lifts", "ATP-TL-02"],
    ["Rear marking plates", "/shop/trailer-parts/safety-signage-marker-plates", "ATP-TP-109"],
    ["Guides", "/guides"],
  ],
};

export const CATEGORY_NAMES = {
  "tail-lifts": "Tail Lifts",
  "trailer-parts": "Trailer Parts",
  accessories: "Accessories",
};

export const CATEGORY_CONTENT = {
  "tail-lifts": {
    heading: "Choosing a tail lift",
    notes: [
      "Our hydraulic cantilever tail lifts come in three capacities: 1.5 tonne aluminium, 2 tonne aluminium and 3 tonne steel. All run on 24V and have 2450mm-wide platforms, with depths of 2200, 2400 or 2600mm depending on the model. A 12V 2.2kW hydraulic power unit is also listed for tail lift systems.",
      "As a rule of thumb from the counter: 1.5T aluminium suits vans and light rigids, 2T aluminium suits most rigid trucks and tray bodies, and 3T steel suits heavy rigids and heavy pallet work.",
      "A truck tail lift is a hydraulic platform at the rear of the body that raises loads from the ground to the deck, turning a rigid truck into a hydraulic lift truck for pallet work without a forklift. It is also called a tailgate lift, a liftgate or, in the UK, a lorry tail lift.",
      "Aluminium truck tail lifts weigh less than steel ones, which leaves more payload on light rigids and vans. Steel lifts suit the heaviest daily work, such as beverage, building supplies and pallet freight, where the platform takes knocks from pallet jacks and forklifts.",
      "Tail lifts are quoted rather than sold off the shelf, because each one is matched to the chassis, platform size, voltage and mounting brackets. Send your chassis model, rear overhang, bed height, body type and the heaviest load you lift, and we confirm the fit before quoting.",
    ],
    faqs: [
      { q: "What does a tail lift's capacity rating mean?", a: "The rated capacity applies with the load's centre of gravity at a stated distance from the body, called the load centre. A load sitting further out on the platform puts more strain on the lift, so check the load centre in the specification and keep heavy loads close to the body." },
      { q: "Why are tail lifts quote-only?", a: "Each lift has to be matched to your chassis, platform dimensions, voltage and mounting brackets. Submit a tail lift enquiry or call the counter and we confirm the fit before quoting." },
      { q: "Do you sell tail lift power units separately?", a: "Yes. A 12V 2.2kW hydraulic power unit with accessories is listed in this category. Check your lift's voltage and hydraulic requirements with the counter before ordering." },
    ],
    guides: ["choosing-a-tail-lift"],
  },
  "trailer-parts": {
    heading: "Truck body hardware and trailer parts",
    notes: [
      "Truck body hardware for building and repairing truck and trailer bodies: door gear and cam locks, hinges, door retainers, paddle locks, door seals, cargo tracks and restraint fittings, curtainsider gear, tipper hardware, side guards, aluminium body profiles and corner caps, plus rear marking plates and heavy vehicle signs.",
      "Most of these truck and trailer components are stocked at our Melbourne trade counter in Campbellfield VIC, where workshops and body builders can collect, and the rest of Australia is served by road freight. Matching a replacement for an original (OEM) part is easiest with measurements of the old part and a photo, so send both if you're unsure.",
      "For refrigerated, food and wash-down bodies, the stainless steel truck components are listed together across the range: 304 stainless rear door and side door hinges, a stainless door retainer, a stainless grab handle, stainless T-handle, flush and recessed paddle locks, and 304 stainless Q-track. All are supplied from our Melbourne counter in Campbellfield.",
      "Body builders usually order by system rather than by single part: a rear door set (locking gear, hinges, seals and retainers), a curtainsider set (tensioners, post bases, gates and pockets) or a tipper set (tailgate hinges, lock bolts and grain locks). Ordering a set together means the parts are checked against each other before dispatch.",
    ],
    faqs: [
      { q: "Do you offer trade pricing?", a: "Yes. ABN workshops and fleet accounts save up to 5 to 10% with priority quotes and 30 day terms. Volume breaks apply over 5 units." },
      { q: "Can I collect from Campbellfield?", a: "Yes. Click and Collect from our Campbellfield trade counter is free, with a 4-hour turnaround." },
    ],
    guides: ["truck-trailer-door-hardware", "rear-marking-plates-vsb12", "adr-84-side-guards-lateral-protection", "cargo-track-e-track-f-track-q-track-guide"],
  },
  accessories: {
    heading: "Body panels and fleet accessories",
    notes: [
      "Composite panels for truck and van bodies (FRP honeycomb, FRP plywood and XPS insulated panels) alongside rubber buffers, chrome wheel nut covers and a steel tool box.",
      "Panels are quoted to order. Send the body dimensions and use (dry freight, heavy-duty doors or refrigerated) and the counter will recommend the panel and sizes.",
    ],
    faqs: [
      { q: "Which panel suits a refrigerated body?", a: "The XPS insulated composite panels, which have a closed-cell extruded polystyrene foam core between FRP skins, are listed for refrigerated van bodies, chiller boxes and temperature-controlled transport." },
      { q: "Honeycomb or plywood-core panels?", a: "FRP honeycomb panels are chosen to save weight. FRP plywood panels have a solid plywood core, listed for heavy-duty doors where hinges, latches and keepers need maximum screw holding." },
    ],
    guides: ["frp-honeycomb-vs-plywood-vs-xps-panels", "truck-toolboxes-latches-wheel-nut-accessories"],
  },
};

/* Keyed by "<category>/<sub slug>". `name` must match the product `sub` value exactly. */
export const SUB_CONTENT = {
  "trailer-parts/safety-signage-marker-plates": {
    name: "Safety Signage & Marker Plates",
    title: "Rear Marking Plates & Heavy Vehicle Signs",
    description: "Class 1 reflective rear marking plates (Cat 33, 34A/B, 41A/B, 615A/B) and DO NOT OVERTAKE TURNING VEHICLE signs, in aluminium or self-adhesive.",
    intro: "Class 1 reflective rear marking plates, zebra strip plates and DO NOT OVERTAKE TURNING VEHICLE signs for trucks and trailers, in rigid aluminium or self-adhesive versions. Also LONG VEHICLE, ROAD TRAIN, OVERSIZE and dangerous goods signs.",
    notes: [
      "Under the NHVR's Vehicle Standards Bulletin 12 (VSB 12), rear marking plates must be fitted to motor vehicles over 12 tonnes GVM and trailers over 10 tonnes GTM. Plates are named by category, which describes their size: Category 33 is a 300 × 300mm symbol plate, 34A/34B are 300 × 400mm plates that add the DO NOT OVERTAKE TURNING VEHICLE legend, 41A/41B are 400 × 100mm strips, and 615A/615B are 600 × 150mm strips for vehicles with a fifth wheel at the rear, such as prime movers.",
      "Aluminium plates suit flat, rigid surfaces. VSB 12 recommends self-adhesive plates for curved surfaces rather than bending a plate. Don't mix reflective material classes on one vehicle.",
    ],
    faqs: [
      { q: "Which vehicles need rear marking plates?", a: "VSB 12 requires them on motor vehicles over 12 tonnes GVM, trailers over 10 tonnes GTM, and buses over 12 tonnes GVM (except urban route buses fitted for standing passengers). Lighter vehicles may fit them voluntarily." },
      { q: "When is a DO NOT OVERTAKE TURNING VEHICLE sign required?", a: "VSB 12 says vehicles or combinations 7.5m or longer that have to straddle lanes or turn from an adjacent lane at intersections must display the message, and vehicles shorter than 7.5m must not. The obligation itself comes from the road rules in each state." },
      { q: "Can I use self-adhesive plates instead of aluminium?", a: "Yes. VSB 12 covers pressure-sensitive (self-adhesive) plates and recommends them for curved surfaces. Whichever you choose, use the same reflective material class on all plates on the vehicle." },
    ],
    guides: ["rear-marking-plates-vsb12"],
  },
  "trailer-parts/door-hardware": {
    name: "Door Hardware",
    title: "Truck & Trailer Door Hardware",
    description: "Door retainers, hold-back catches, paddle locks, strap hinges, grab handles and seal corner tabs for pantechs, vans, curtainsiders and toolboxes.",
    intro: "Door retainers and hold-back catches, paddle locks and flush paddle handles, strap hinges, grab handles and door seal corner tabs for pantechs, refrigerated vans, curtainsiders, toolboxes and service bodies.",
    notes: [
      "A door retainer holds an open door against the body so it can't swing while you load. They come in several arm lengths and finishes, from zinc-plated steel for general freight bodies to stainless steel for refrigerated vans and wash-down bodies.",
      "Paddle locks and flush paddle handles suit toolboxes, canopies and side doors. For rear doors locked by vertical bars, see Door Gear.",
    ],
    faqs: [
      { q: "Stainless steel or zinc-plated?", a: "Stainless steel (304) suits refrigerated, food and wash-down bodies, where corrosion is the main risk. Zinc-plated steel suits general freight bodies and costs less." },
      { q: "How do I match a replacement part?", a: "Measure the old part (overall length, hole centres and arm length for retainers) and send the measurements with a photo to the counter. We'll match it before dispatch." },
    ],
    guides: ["truck-trailer-door-hardware"],
  },
  "trailer-parts/tipper-hardware": {
    name: "Tipper Hardware",
    title: "Tipper Body Hardware & Tailgate Hinges",
    description: "Heavy-duty tipper hinges with gudgeons, a 25mm tailgate grain lock bolt, an aluminium grain lock, a 400mm alloy grain door and tipper ladders.",
    intro: "Heavy-duty tipper tailgate hinges with gudgeons (with or without a hole), a 25mm tailgate grain lock bolt, an aluminium grain lock and a 400mm alloy grain door, plus slide-out and fixed ladders for tipper bodies.",
    notes: [
      "A tipper tailgate hangs from hinges along its top edge so it can swing out as the body tips. A 2-way tailgate also drops down from the bottom, and a 3-way (swing) tailgate can swing to the side as well. Whichever type you run, the tipper body hinges and their gudgeons take the full weight of the gate and the load pushing against it, so replace worn pins and gudgeons before the gate starts to sag or drag.",
      "The 400mm alloy grain door and the 25mm grain lock fit tailgate cut-outs on grain tippers and trailers, for controlled unloading.",
    ],
    faqs: [
      { q: "Do you sell 2-way or 3-way tailgate hinge kits?", a: "Complete 2-way and 3-way tailgate hinge kits aren't in the online range at the moment. For replacing a worn tipper hinge, the heavy-duty tipper hinges with gudgeons are listed here. Send the pin diameter and hinge measurements to the counter to check the fit." },
      { q: "Gudgeon hinge with or without a hole?", a: "Both versions are listed. Match the hinge you are replacing, or send a photo and measurements to the counter and we'll confirm which one fits." },
      { q: "Do you have ladders for tipper bodies?", a: "Yes. A 7-step aluminium tipper ladder, and 2-step and 3-step zinc-plated slide-out ladders that mount under the chassis." },
    ],
    guides: ["tipper-tailgate-hinges-grain-locks-guide"],
  },
  "trailer-parts/side-guards": {
    name: "Side Guards",
    title: "Truck & Trailer Side Guards",
    description: "Aluminium side guard systems (3500mm and 6500mm pairs), 6.5m profile tube, adjustable brackets, rail caps, corner covers and 90° connectors.",
    intro: "Aluminium side guard systems in 3500mm and 6500mm pairs, plus 6.5m profile tube, adjustable 735mm rail brackets, rail end caps, corner covers and 90° connectors for repairs and custom lengths.",
    notes: [
      "Side guards, also called lateral protection, fill the open space between the wheels to reduce the risk of pedestrians, cyclists and motorcyclists going under the vehicle.",
      "The 3500mm pair suits rigid trucks and short trailers, and the 6500mm pair suits semi-trailers and B-doubles. The rail caps suit 100 × 30mm tube.",
      "Side guards are also known as side under-run protection, chassis guards or truck chassis guard rails, and this shelf carries the chassis guard hardware to go with them. The aluminium profile tube can be cut to length to suit the space between the axles, and damaged sections can be replaced without changing the whole system.",
    ],
    faqs: [
      { q: "Are side guards a legal requirement?", a: "It depends on the vehicle type, when it was built and where it operates. Check with your body builder or the NHVR before relying on a fitment for compliance." },
      { q: "Can I buy parts to repair a damaged guard?", a: "Yes. Profile tube, brackets, end caps, corner covers and connectors are all sold separately." },
    ],
    guides: ["adr-84-side-guards-lateral-protection"],
  },
  "trailer-parts/cargo-control": {
    name: "Cargo Control",
    title: "Cargo Control & Load Restraint Fittings",
    description: "Shoring bars, E/Q-track and F-track end fittings with webbing straps, track end caps, recessed 2T lashing rings and curtain track rollers.",
    intro: "Load restraint fittings for vans, pantechs, curtainsiders and decks: an adjustable steel shoring bar, E & Q-track and F-track end fittings with webbing straps, track end caps, a recessed 2,000kg lashing ring and curtainsider track rollers.",
    notes: [
      "End fittings clip into wall or floor track to anchor straps and bars. Match the fitting to the track profile you have (E, F, Q or O track), as they aren't interchangeable.",
      "Plan restraint for the load as a whole, using the National Transport Commission's Load Restraint Guide, and check every fitting's rating against the forces involved.",
    ],
    faqs: [
      { q: "Which end fitting suits my track?", a: "Use E & Q-track fittings with E or Q track and F-track fittings with F track. If you're unsure which profile you have, send a photo of the track to the counter." },
      { q: "What's the shoring bar for?", a: "It braces across the body of a pantech or van to stop loads moving. The quick-release lever handle adjusts it to the body width." },
    ],
    guides: ["cargo-track-e-track-f-track-q-track-guide"],
  },
  "trailer-parts/door-seals": {
    name: "Door Seals",
    title: "Truck & Trailer Door Seals",
    description: "PVC door seals in 20, 25, 30, 55 and 85mm profiles, PVC J-profile and 30 × 55mm rubber seal, with corner tabs, for pantech, van and refrigerated doors.",
    intro: "PVC door seals in 20, 25, 30, 55 and 85mm profiles (4 to 5m lengths), a 25 × 30mm PVC J-profile, a 30 × 55mm rubber seal and matching corner tabs for pantech, van, trailer and refrigerated doors.",
    notes: [
      "Choose the profile by the gap it has to close. With the door shut, measure the gap between door and frame, then the depth of the face the seal mounts to. The wider 55 and 85mm profiles suit wide-gap trailer and pantech rear doors.",
      "Grey PVC and black rubber corner tabs finish the seal neatly at the door corners.",
    ],
    faqs: [
      { q: "How do I measure for a replacement seal?", a: "Measure the full perimeter you need to seal and the profile of the old seal (width and depth). If you can, send a photo of the cut end of the old seal with a ruler alongside." },
      { q: "PVC or rubber?", a: "Match what's fitted now unless it's failing. If you're unsure, send a photo of the profile and the door type, and the counter will recommend one." },
    ],
    guides: ["truck-trailer-door-hardware"],
  },
  "trailer-parts/tracks": {
    name: "Tracks",
    title: "Cargo Tracks: E, F, O and Q Track",
    description: "Zinc-plated E-track (132mm, 3.0m), O-track (85mm, 3.0m), steel F-track and steel or 304 stainless Q-track (4.5m) for load restraint.",
    intro: "Zinc-plated E-track (132mm, 3.0m), O-track (85mm, 3.0m), steel F-track (3050mm) and Q-track in steel or 304 stainless (4.5m) for load restraint in vans, pantechs, trailers and curtainsiders.",
    notes: [
      "Track is fixed to walls, floors or curtain rails and accepts end fittings and straps at many points along its length, so the load can be restrained wherever it sits.",
      "Stainless Q-track suits wet and marine conditions. Finish exposed track ends with the safety end caps listed under Cargo Control.",
    ],
    faqs: [
      { q: "E-track, F-track, O-track or Q-track?", a: "They're different profiles with different slot patterns, and fittings aren't interchangeable between them. If you're adding to an existing body, match the track already fitted. For a new body, ask the counter which system suits your load." },
    ],
    guides: ["cargo-track-e-track-f-track-q-track-guide"],
  },
  "trailer-parts/door-gear": {
    name: "Door Gear",
    title: "Door Gear & Cam Lock Kits",
    description: "Cam lock kits for 22, 27 and 34mm pipe, 27mm door locking gear kits with lever handles, cam gear sub-assemblies and stainless 27mm door gear.",
    intro: "Cam lock kits for 22, 27 and 34mm locking pipe, a 27mm door locking gear kit with lever handle (200L / 200R), a 27mm cam gear sub-assembly and 27mm stainless door gear for truck and trailer rear doors.",
    notes: [
      "Door gear is the vertical locking bar on a rear door, with cams at each end that engage keepers on the door frame, worked by a lever handle. The size is set by the bar's outside diameter, which is 22, 27 or 34mm in our range.",
      "Parts are handed. L and R in the part name mean left- and right-hand versions, so check which side of the opening your door sits on.",
    ],
    faqs: [
      { q: "How do I know which size I need?", a: "Measure the outside diameter of the existing locking bar: 22mm suits light commercial vans and bodies, 27mm suits truck and trailer doors, and 34mm suits heavy-duty trailer and semi doors." },
      { q: "What is the sub-assembly without a handle for?", a: "It's the cam gear without an operating handle, for workshops fitting their own handle or reusing a good one." },
    ],
    guides: ["truck-trailer-door-hardware"],
  },
  "trailer-parts/hinges": {
    name: "Hinges",
    title: "Truck & Trailer Door Hinges",
    description: "Rear door strap hinges in steel (weld or bolt lug, 280mm) and 304 stainless (260mm), plus steel and polished stainless side door hinges.",
    intro: "Rear door strap hinges in steel, with weld-on or bolt-on lug (280mm), and in 304 stainless with bolt lug (260mm), plus steel (85 × 206mm) and polished 304 stainless side door hinges.",
    notes: [
      "Weld-lug hinges are welded to the body frame. Bolt-lug hinges bolt on, which suits bodies where welding isn't practical.",
      "Stainless hinges suit refrigerated vans and bodies that are washed down often. Match the length and hole pattern to the hinge you're replacing.",
    ],
    faqs: [
      { q: "Weld lug or bolt lug?", a: "Use whatever your body is built for. Weld lugs need a steel frame to weld to. Bolt lugs suit bodies where welding is impractical, or where you want to replace the hinge without hot work." },
    ],
    guides: ["truck-trailer-door-hardware"],
  },
  "trailer-parts/profiles": {
    name: "Profiles",
    title: "Aluminium Truck Body Profiles",
    description: "Aluminium body extrusions: top rail (5.0m), intermediate body profile (4.3m), bottom rail side coaming (4.3m) and roof bow support top-hat (5.0m).",
    intro: "Aluminium body extrusions for truck and trailer builders: top rail body profile (5.0m), intermediate body profile (4.3m), bottom rail side coaming (4.3m) and a roof bow support top-hat profile (5.0m).",
    notes: [
      "Profiles frame and join body panels. The top rail runs along the roof line, the bottom rail and side coaming finish the floor edge, the intermediate profile joins wall panels, and the top-hat section supports roof bows.",
      "Profiles are sold in the lengths shown, for cutting to suit. Check the profile's panel channel against your panel thickness before ordering.",
    ],
    faqs: [
      { q: "Will these suit my panels?", a: "Send the panel type and thickness and the counter will confirm which profile fits." },
    ],
    guides: ["frp-honeycomb-vs-plywood-vs-xps-panels"],
  },
  "trailer-parts/corner-caps": {
    name: "Corner Caps",
    title: "Truck Body Aluminium Corner Caps",
    description: "Aluminium corner caps for square-cornered truck and trailer bodies: 3-way corner cap, and ALLT and PTB caps with matching outer covers.",
    intro: "Aluminium corner caps for square-cornered truck and trailer bodies: a 3-way corner cap, and ALLT and PTB corner caps with matching outer covers.",
    notes: [
      "Corner caps close and protect the joint where the roof, walls and front or rear frame meet. Match the cap style (3-way, ALLT or PTB) to the profile system on your body. The PTB cap suits the front top corner of van and pantech bodies.",
    ],
    faqs: [
      { q: "Which corner cap do I need?", a: "Match the cap to the one you're replacing, or send a photo of the corner and the profiles meeting there. The counter will identify the style." },
    ],
    guides: ["frp-honeycomb-vs-plywood-vs-xps-panels"],
  },
  "trailer-parts/latches": {
    name: "Latches",
    title: "Trailer Gate & Tailgate Latches",
    description: "Spring-loaded locking latches, a heavy-duty 12mm-pin spring latch and an over-centre latch fastener for trailer gates, ramps, tailgates and drop sides.",
    intro: "A spring-loaded locking latch, a heavy-duty spring latch with 12mm pin (160mm long) and a heavy-duty over-centre latch fastener for trailer gates, ramps, tailgates, ute trays, drop sides and tipper gates.",
    notes: [
      "Spring latches lock a pin into a gate, ramp or door. Over-centre fasteners pull a gate or drop side up tight and hold it there under tension.",
      "Check three things before ordering a replacement latch: the pin diameter, how far the pin has to travel to engage the keeper, and whether the latch bolts or welds on. Measuring the old latch and its keeper together avoids a part that fits the gate but misses the striker.",
    ],
    faqs: [
      { q: "Spring latch or over-centre fastener?", a: "Use a spring latch to lock something in place, and an over-centre fastener to clamp a gate or drop side closed against rattle." },
      { q: "Can I weld a spring latch onto a steel gate?", a: "Yes, on steel gates and drop sides. Remove the spring and any plastic parts first if the latch has them, keep the weld away from the pin bore, and paint the weld afterwards to stop rust. For aluminium bodies use a bolt-on latch." },
      { q: "Why does my tailgate still rattle with the latch closed?", a: "A spring latch locks a gate but does not pull it tight. If the gate rattles on rough roads, add an over-centre fastener or an anti-luce fastener so the gate is clamped against its stop." },
    ],
    guides: ["truck-toolboxes-latches-wheel-nut-accessories"],
  },
  "trailer-parts/locks": {
    name: "Locks",
    title: "Paddle Lock Kits",
    description: "Paddle lock kits for toolboxes, canopies and side doors, a flush stainless lock with blind mount, and a recessed stainless kit for 16mm-rod trailer doors.",
    intro: "Paddle lock kits for toolboxes, canopies and side doors: a 105 × 25mm left-hand kit and a flush-mount stainless lock with blind mount. Also a recessed stainless paddle lock kit (152 × 320mm) for rear trailer doors with 16mm rods.",
    notes: [
      "Check the handing before ordering: left- and right-hand kits mirror each other. For more paddle locks and handles, see Door Hardware.",
    ],
    faqs: [
      { q: "Left or right hand?", a: "It depends on which side the lock's latch must throw. Match the part you're replacing, or tell the counter which way the door opens." },
    ],
    guides: ["truck-toolboxes-latches-wheel-nut-accessories", "truck-trailer-door-hardware"],
  },
  "trailer-parts/curtain-gear": {
    name: "Curtain Gear",
    title: "Curtainsider & Tautliner Gear",
    description: "Left- and right-hand HT curtain tensioners and a sliding post base locking assembly for curtainsider and tautliner bodies.",
    intro: "Left- and right-hand HT curtain tensioners and a sliding post base locking assembly for curtainsider and tautliner bodies.",
    notes: [
      "Curtain tensioners tighten the side curtain at the ends of the body. Sliding post base locks hold the removable side posts in position. Tensioners are handed, so order the left or right version to suit the end of the body.",
      "Worn tensioners are the usual cause of a curtain that flaps at speed or will not close square at the rear post. Replace tensioners in pairs on the same side so both ends of the curtain pull evenly, and check the curtain buckles and straps at the same time.",
    ],
    faqs: [
      { q: "Do you carry other curtainsider parts?", a: "Yes. See Canvas Stands for roof supports, Tracks for Q-track, and Cargo Control for curtainsider track rollers and strap fittings." },
      { q: "How do I tell a left-hand tensioner from a right-hand one?", a: "Stand behind the vehicle facing forward. The tensioner on your left is left-hand and the one on your right is right-hand. Match the part you are replacing, or send a photo to the counter." },
      { q: "Do the sliding post base locks suit my body?", a: "They suit removable side posts that slide along a bottom rail. Measure the post section and the rail profile and compare them with the dimensions in the listing, or send them to the counter to check before ordering." },
    ],
    guides: ["curtainsider-tautliner-gates-tensioners-guide"],
  },
  "trailer-parts/canvas-stands": {
    name: "Canvas Stands",
    title: "Canvas Stands & Tautliner Roof Supports",
    description: "Heavy-duty canvas support stands in 1250mm, 1995mm and 2045mm widths for tautliner bodies.",
    intro: "Heavy-duty canvas support stands in 1250mm, 1995mm and 2045mm widths for tautliner bodies.",
    notes: [
      "Canvas stands support the roof canvas across the body. Choose the width to suit the inside of your body and match the existing stands.",
      "A bent or missing canvas stand lets the roof canvas sag and hold water, which wears the canvas and can let it tear in wind. Replace damaged stands with the same width so the canvas sits evenly along the body, and check the fixings at each end while the stand is out.",
    ],
    faqs: [
      { q: "Which width do I need?", a: "Measure an existing stand, or the inside width of the body where the stand sits, then pick the nearest of 1250, 1995 or 2045mm." },
      { q: "Are canvas stands the same as roof bows?", a: "They do a similar job: both support the roof covering across the width of the body. Canvas stands are used on tautliner and curtainsider bodies with a canvas roof." },
      { q: "How many stands does a body need?", a: "Match the number and spacing already on the body. Body builders space them so the canvas does not sag between supports, so replace like for like." },
    ],
    guides: ["curtainsider-tautliner-gates-tensioners-guide"],
  },
  "accessories/frp-honeycomb-panels": {
    name: "FRP Honeycomb Panels",
    title: "FRP Honeycomb Panels for Truck Bodies",
    description: "20mm FRP honeycomb panels with a polypropylene honeycomb core: 4300 × 2300 side panels, 2400 × 2300 front panel and 1200mm door panels.",
    intro: "20mm FRP honeycomb sandwich panels for truck and van bodies, with a polypropylene honeycomb core and gelcoat FRP skins. Sizes are 4300 × 2300mm side panels (including a raw-edge version), a 2400 × 2300mm front panel, and 1200mm-wide door panels in 2400, 2800 and 3200mm lengths.",
    notes: [
      "Honeycomb panels are chosen for low weight. The polypropylene core is far lighter than solid plywood or steel walls, which protects payload.",
      "Where hinges, latches and keepers need maximum screw holding, consider FRP plywood door panels. For refrigerated bodies, see the XPS insulated panels in Accessories.",
      "Panels are quoted to order, so send your body dimensions.",
    ],
    faqs: [
      { q: "Honeycomb or plywood-core panels?", a: "Use honeycomb for side and front walls where weight matters most. Use FRP plywood for doors that carry heavy hardware or take forklift knocks." },
      { q: "How do I order panels?", a: "Panels are price on application. Send an enquiry with the body dimensions and quantities, and the counter will quote." },
    ],
    guides: ["frp-honeycomb-vs-plywood-vs-xps-panels"],
  },
  "accessories/frp-plywood-panels": {
    name: "FRP Plywood Panels",
    title: "FRP Plywood Door Panels",
    description: "20mm FRP plywood door panels (structural plywood core, FRP gelcoat skins), 1200mm wide in 2400, 2800 and 3200mm lengths.",
    intro: "20mm FRP plywood door panels, with a structural plywood core between FRP gelcoat skins, 1200mm wide in 2400, 2800 and 3200mm lengths, for heavy-duty van, truck and trailer doors.",
    notes: [
      "The solid plywood core gives hinges, latches and keepers more to hold than a honeycomb core, which suits doors working hard on distribution and linehaul fleets.",
      "Panels are quoted to order, so send the door sizes and quantities.",
      "FRP plywood panels are used where a door has to stay flat and keep its hardware tight after years of daily opening. The gelcoat skins wipe clean and resist scuffs from pallet jacks and forklifts. Seal any cut edges and fixing holes so moisture cannot reach the plywood core.",
    ],
    faqs: [
      { q: "Why plywood-core for doors?", a: "Doors carry the most hardware and take the knocks. A solid core holds screws and bolts better than a honeycomb core." },
      { q: "Can panels be cut to size?", a: "Yes. Panels can be cut to size by the body builder. Seal every cut edge and drilled hole so water cannot get into the core." },
      { q: "What do I need to send for a quote?", a: "Send the door sizes (height and width), the number of doors and the delivery postcode. The counter will confirm panel lengths and freight." },
    ],
    guides: ["frp-honeycomb-vs-plywood-vs-xps-panels"],
  },
  "accessories/xps-insulated-panels": {
    name: "XPS Insulated Panels",
    title: "Insulated XPS Composite Panels",
    description: "30mm closed-cell XPS insulated composite panels with food-grade FRP skins, 1200mm wide in 2800 and 3200mm lengths for refrigerated trucks.",
    intro: "30mm extruded polystyrene (XPS) insulated composite panels with food-grade FRP gelcoat skins, 1200mm wide in 2800 and 3200mm lengths, for refrigerated van bodies and cold-chain trailers.",
    notes: [
      "Closed-cell XPS foam resists moisture absorption and helps limit thermal bridging across refrigerated walls and chiller boxes.",
      "Panels are quoted to order, so send your refrigerated body dimensions and quantities to our Campbellfield trade counter.",
      "For a refrigerated body, the panel is only part of the job: seal panel joints and corners, use door seals that suit refrigerated doors, and keep fixings from bridging the two skins. Gaps and cold bridges cost more in fridge running time than a few millimetres of panel thickness.",
    ],
    faqs: [
      { q: "When should I choose XPS panels over honeycomb?", a: "Choose XPS insulated panels for refrigerated trucks, chiller boxes and cold-chain haulage where thermal R-value matters; choose FRP honeycomb for dry freight bodies." },
      { q: "Are XPS panels suitable for food transport?", a: "The panels have food-grade FRP gelcoat skins, so the surfaces can be washed down. Ask your body builder about the full body build, including seals and floors, for your food safety plan." },
      { q: "What do I need to send for a quote?", a: "Send the body dimensions, the number and size of panels, whether the body is chiller or freezer, and the delivery postcode." },
    ],
    guides: ["frp-honeycomb-vs-plywood-vs-xps-panels"],
  },
  "accessories/tool-boxes": {
    name: "Tool Boxes",
    title: "Steel Truck & Trailer Tool Boxes",
    description: "Lockable 1200 x 450 x 400mm steel tool boxes for ute trays, rigid truck chassis rails and trailer drawbars, shipped Australia-wide.",
    intro: "Heavy-duty commercial 1200 x 450 x 400mm steel tool box with lockable lid closure for storing straps, chains, binders and tools across trays, chassis rails and A-frames.",
    notes: [
      "Verify chassis clearance above exhaust shields, air tanks and tyre arcs before bolting onto underbody brackets or tray headboards.",
      "Mount a tool box on brackets rated for its loaded weight, not its empty weight. A full box of chains and binders can weigh several times the box itself, so use all the mounting points, check the bolts after the first few hundred kilometres, and keep heavy items low and near the mounting side.",
    ],
    faqs: [
      { q: "What fits inside a 1200 x 450 x 400mm truck toolbox?", a: "A 1.2-metre underbody or deck locker comfortably holds ratchet tie-down straps, load binders, transport chains, shackle kits and wheel braces." },
      { q: "Where can I mount the tool box?", a: "Common spots are under the tray between the chassis rails, on a headboard, or on a trailer drawbar. Check clearance to tyres, exhaust, air tanks and moving parts before drilling." },
      { q: "Is the tool box lockable?", a: "Yes, the lid has a lockable closure. For replacement locks, see the paddle locks under Trailer Parts." },
    ],
    guides: ["truck-toolboxes-latches-wheel-nut-accessories"],
  },
  "accessories/buffers": {
    name: "Buffers",
    title: "Truck Dock & Tailgate Rubber Buffers",
    description: "250x80mm and 280mm heavy D-section vulcanised rubber dock buffers with recessed bolt holes for commercial trucks, docks and tailgates.",
    intro: "Compact 250 x 80mm and heavy 280 x 80 x 75mm D-section vulcanised rubber buffer blocks that protect truck rear coaming frames, loading ramps and tipper tailgates.",
    notes: [
      "Recessed bolt channels sit fastener heads safely below the strike face to prevent scratching loading dock plates. Tighten mounting bolts diagonally onto a flat, rust-free channel.",
      "Replace buffers before they wear through to the mounting bolts. A worn buffer lets the body or dock plate take the impact, which damages the rear frame and the dock. Fit buffers at the same height on both sides so the truck meets the dock square.",
    ],
    faqs: [
      { q: "250x80mm buffer or 280mm D-section buffer?", a: "Choose the 250x80mm block for compact trays, doors and light decks; choose the hollow 280mm D-section block for heavy warehouse docks and semi-trailer rear coamings." },
      { q: "What bolts do I need?", a: "Use bolts and washers that suit the hole size in the buffer and the thickness of the frame you are bolting to. Keep the bolt heads below the face of the rubber so they never touch the dock." },
      { q: "Can I use these buffers on a tailgate?", a: "Yes. They suit tailgates, rear frames and loading ramps where metal would otherwise strike metal." },
    ],
    guides: ["truck-toolboxes-latches-wheel-nut-accessories"],
  },
  "accessories/wheel-accessories": {
    name: "Wheel Accessories",
    title: "Chrome Truck Wheel Nut Covers (32mm & 33mm)",
    description: "Pack of 10 push-on mirror-chrome ABS wheel nut covers in 32mm and 33mm sizes with internal grip splines for trucks and trailers.",
    intro: "32mm and 33mm mirror-chrome electroplated ABS push-on wheel nut cover packs with internal serrated grip teeth to protect commercial truck wheel nuts from road grime and salt.",
    notes: [
      "Check your socket wrench size before ordering: European and trailer axles commonly take 32mm caps, while Japanese and heavy drive studs commonly take 33mm caps.",
      "Nut covers keep dirt and road salt off wheel nuts and studs, which makes them easier to undo at the next tyre change. Remove the covers before any wheel work, check wheel nut torque to the vehicle maker's figure, and refit the covers once the nuts are checked.",
    ],
    faqs: [
      { q: "How do I check 32mm vs 33mm nut cover sizing?", a: "Test your wheel nut with a 32mm or 33mm socket or Vernier caliper across flat hex faces; push-on spline caps fit snugly without special tools." },
      { q: "How many covers do I need?", a: "One cover per wheel nut. A ten-stud wheel takes one pack of ten, so count the studs on each wheel you want to cover." },
      { q: "Do nut covers get in the way of wheel nut checks?", a: "They have to come off for a torque check or to see nut indicators. They push on and pull off without tools." },
    ],
    guides: ["truck-toolboxes-latches-wheel-nut-accessories"],
  },
  "tail-lifts/power-units": {
    name: "Power Units",
    title: "12V Hydraulic Tail Lift Power Units & Packs",
    description: "Complete 12V 2.2kW electro-hydraulic power pack with 8L steel tank, lowering solenoid valve, 150A relay and pre-wired harness.",
    intro: "Drop-in replacement 12V DC 2.2kW hydraulic power unit assembly with integrated safety relief valve, manual lowering override, 150A solenoid and slotted chassis bracket.",
    notes: [
      "Confirm vehicle battery voltage (12V vs 24V), mounting clearances and port fittings (G3/8 BSPP) before ordering replacement hydraulic packs.",
      "Many tail lift faults that look like a failed pump are electrical: flat batteries, a corroded earth or a tired solenoid. Check battery voltage under load and the main earth before replacing a power unit, and when you do replace it, change the hydraulic oil and filter at the same time.",
    ],
    faqs: [
      { q: "Does the 12V 2.2kW power unit suit tippers and tail lifts?", a: "Yes, it suits 12V commercial tail lifts, tippers and loading hoists up to 21 MPa nominal relief pressure; confirm flow rate and voltage against your existing unit." },
      { q: "Will a 12V power unit work on a 24V truck?", a: "No. The power unit must match the vehicle and lift voltage. Check the label on your existing unit or ask the counter." },
      { q: "What information do you need to match a replacement?", a: "Send the lift make and model, the voltage, a photo of the existing power unit and its label, and the hose port sizes." },
    ],
    guides: ["choosing-a-tail-lift"],
  },
  "trailer-parts/roof-coils": {
    name: "Roof Coils",
    title: "Aluminium Truck & Trailer Roof Coils (2515mm)",
    description: "0.8mm x 2515mm wide 5052-H32 marine aluminium truck roof coil (sold per kg) for one-piece seamless pantech and van roofs.",
    intro: "Continuous tension-levelled 0.8mm x 2515mm wide marine-grade 5052-H32 aluminium sheet coil eliminating leaky lap joints across truck and trailer roofs.",
    notes: [
      "Wide 2515mm sheet spans standard rigid pantech and semi-trailer widths cleanly in one piece, trimming deadweight compared with steel sheeting.",
      "A one-piece roof sheet has no lap joints for water to get through, which is where many pantech and van roofs start to leak. Work out the length from the body length plus the overhang you need at each end, and ask the counter to convert that to weight for the quote.",
    ],
    faqs: [
      { q: "How is the 2515mm aluminium roof coil sold?", a: "It is priced per kilogram and cut/supplied to suit bodybuilder roof lengths; combine with Top Rail 01 and 5.0m Top-Hat Roof Bows." },
      { q: "What thickness is the roof coil?", a: "It is 0.8mm 5052-H32 aluminium, 2515mm wide." },
      { q: "Do you supply the roof frame parts?", a: "Yes. Top rails, roof bows and other body profiles are listed under Profiles, so the roof can be ordered as a set." },
    ],
    guides: ["frp-honeycomb-vs-plywood-vs-xps-panels"],
  },
  "trailer-parts/gates": {
    name: "Gates",
    title: "Curtainsider Steel Side Gates (1220 x 1500mm)",
    description: "Enamel-blue 1220 x 1500mm tubular steel curtainsider side gate with horizontal bracing and drop-in 4-inch pocket pins.",
    intro: "1220 x 1500mm welded tubular steel curtainsider side containment gate with mid-rail brace and drop-in pins seating straight into 4-inch trailer coaming pockets.",
    notes: [
      "Pair with our Weld-On 4-Inch Gate Pockets (100 x 50mm opening) and HT-01/HT-02 curtain tensioners for complete tautliner load containment.",
      "Side gates hold the load in when the curtain is open and stop freight pushing against the curtain on the road. Check that the gate pins are straight and the coaming pockets are clean before loading, and replace a bent gate rather than forcing it into the pockets.",
    ],
    faqs: [
      { q: "Will the 1220x1500mm steel gate suit 4-inch coaming pockets?", a: "Yes, the lower pins drop cleanly into standard 100 x 50mm (4-inch) coaming gate pockets." },
      { q: "How many gates does a curtainsider need?", a: "That depends on the body length and the load. Match the number already fitted, or ask your body builder." },
      { q: "Do you sell the pockets the gate sits in?", a: "Yes. Weld-on 4-inch gate pockets are listed under Gate Hardware." },
    ],
    guides: ["curtainsider-tautliner-gates-tensioners-guide"],
  },
  "trailer-parts/gate-hardware": {
    name: "Gate Hardware",
    title: "Weld-On 4-Inch Trailer Gate Pockets",
    description: "Pressed mild steel 4-inch (100 x 50mm internal) weld-on coaming gate pockets for truck trays, flatbeds and curtainsiders.",
    intro: "Heavy pressed mild steel 4-inch weld-on side gate pockets featuring a U-notch coaming saddle and 100 x 50mm internal clearance.",
    notes: [
      "Suits flatbeds, bogie trailers and tautliners; clean mill scale before welding along the side coaming rail.",
      "Space pockets to suit the gates and posts you will use, and line them up so every gate drops in without forcing. A pocket welded slightly out of line makes the gate bind, and drivers end up hammering the gate in and bending the pins.",
    ],
    faqs: [
      { q: "What gate leg size fits a 4-inch pocket?", a: "It accepts standard 100 x 50mm (4-inch) steel curtain gate and dropside posts." },
      { q: "Can I bolt these pockets on instead of welding?", a: "These pockets are made to be welded to a steel coaming rail. For aluminium bodies, ask the counter about other options." },
      { q: "Do they come painted?", a: "They are supplied in mild steel ready for welding. Paint or galvanise after welding to protect them from rust." },
    ],
    guides: ["curtainsider-tautliner-gates-tensioners-guide"],
  },
  "trailer-parts/brackets": {
    name: "Brackets",
    title: "Semi-Trailer Radius Guard Mounting Brackets",
    description: "Galvanised 275 x 65 x 5mm gusseted steel radius mudguard mounting brackets for semi-trailers and heavy trucks.",
    intro: "Heavy 5mm galvanized structural steel radius mounting brackets (275 x 65mm) with triangular bracing for rigid trailer wheel mudguards.",
    notes: [
      "Inspect mudguard brackets regularly on linehaul and quarry trailers; replace bent mounts before guards crack or foul tyres.",
      "Mudguard brackets take vibration and stone strikes all day. Check them for cracks at the weld and at the bend whenever the trailer is serviced. A broken bracket lets the guard drop onto the tyre, so replace cracked brackets in pairs on the same axle.",
    ],
    faqs: [
      { q: "Do radius guard brackets come galvanized?", a: "Yes, this heavy 5mm bracket is galvanized against road spray and gravel impact." },
      { q: "What size are the brackets?", a: "They are 275 × 65mm in 5mm galvanised steel with a brace for extra strength." },
      { q: "Do they suit any mudguard?", a: "They suit radius mudguards on semi-trailers and heavy trucks. Check the hole positions against your guard before ordering." },
    ],
    guides: ["adr-84-side-guards-lateral-protection"],
  },
  "trailer-parts/fasteners": {
    name: "Fasteners",
    title: "Anti-Luce Dropside Fasteners (12mm Bolt-On)",
    description: "Zinc-plated 12mm bolt-on anti-luce drop catches with M12 shank and serrated adjustment collar for ute trays and trailers.",
    intro: "Heavy-duty 12mm pin M12 bolt-on anti-luce clips with rotating locking groove and nut adjustment for dropsides, gates and ramps.",
    notes: [
      "Adjust the hex lock collar on fitting so dropside gates pull snugly against seals without tailgate rattle on unsealed tracks.",
      "Anti-luce fasteners pull a dropside or gate tight and hold it there, so it cannot bounce open on rough roads. Fit them at each gate post, set the adjustment so the gate is firm but still easy to release, and recheck the adjustment as the seals bed in.",
    ],
    faqs: [
      { q: "Weld-on or bolt-on anti-luce clip?", a: "This M12 bolt-on anti-luce fastener bolts cleanly through coamings or tray pockets without welding." },
      { q: "How is the fastener adjusted?", a: "Use the adjustment nut on the M12 shank to set how tightly the fastener pulls the gate closed, then lock it in place." },
      { q: "Is it suitable for ute trays?", a: "Yes. It suits ute tray dropsides, trailer gates and ramps." },
    ],
    guides: ["truck-toolboxes-latches-wheel-nut-accessories"],
  },
  "trailer-parts/bolts": {
    name: "Bolts",
    title: "Heavy Steel Spring Bolts for Doors & Gates",
    description: "Self-returning steel spring bolts for truck box tailgates, trailer ramps, livestock crates and farm dropside doors.",
    intro: "Heavy commercial carbon steel spring bolt latches with open-hold notch keeping gates, ramps and access doors safely latched.",
    notes: [
      "Weld or bolt cleanly onto gate stiles; lock the shoot handle open while unloading so heavy ramps swing unobstructed.",
      "A spring bolt shoots into its keeper on its own when the gate or door closes, so it is quick to use with gloves on. Line up the keeper so the bolt enters without rubbing, and grease the bolt now and then so it keeps springing home in dust and wet weather.",
    ],
    faqs: [
      { q: "Can this spring bolt hold open while loading?", a: "Yes, pull and rotate the lever into the receiver notch to lock the bolt retracted cleanly." },
      { q: "Can the spring bolt be welded or bolted on?", a: "It can be welded or bolted onto the gate frame. Line it up with its keeper before fixing it in place." },
      { q: "What is it used for?", a: "Truck box tailgates, trailer ramps, livestock crates and dropside doors: anywhere a gate needs to latch itself when it is closed." },
    ],
    guides: ["truck-trailer-door-hardware"],
  },
  "trailer-parts/structure": {
    name: "Structure",
    title: "Curtainsider Slide Post Bottom Bases",
    description: "Zinc-plated heavy steel curtainsider sliding post bottom locking bases for removable tautliner side pillars.",
    intro: "Zinc-plated structural steel sliding post base assemblies anchoring movable tautliner pillars firmly along bottom trailer side coamings.",
    notes: [
      "Keep bottom coaming tracks clear of pallet splinters so sliding post latches lock square without play.",
      "If a sliding post will not lock square, check the bottom rail before blaming the base: splinters, stones and dented rail edges are the usual cause. Replace a worn or bent base so the post sits upright, otherwise the curtain will not tension evenly along the body.",
    ],
    faqs: [
      { q: "Are these left or right handed?", a: "Check your bottom coaming profile and pillar cross-section against the dimensions in the listing before ordering." },
      { q: "How do I know the base will fit my rail?", a: "Measure your bottom rail profile and post section, then compare them with the dimensions in the listing, or send the measurements and a photo to the counter." },
    ],
    guides: ["curtainsider-tautliner-gates-tensioners-guide"],
  },
};

export const subContentFor = (category, sub) => SUB_CONTENT[`${category}/${sub}`] || null;
