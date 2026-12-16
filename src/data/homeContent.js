/* Homepage copy, kept apart from seoContent.js so the homepage bundle does not carry every category page's text. */
/* Homepage H1 and overview section; "{address}" is replaced with the trade counter address. */
export const HOME_CONTENT = {
  h1: "Truck & Trailer Parts Australia · Tail Lifts & Fleet Spares",
  heading: "Heavy-Duty Truck & Trailer Parts Supplied Australia-Wide",
  paragraphs: [
    "Aurex Truck Parts supplies commercial transport fleets, bodybuilders, workshops and owner-drivers right across Australia with stocked trailer hardware, cargo restraint gear, composite body panels and hydraulic tail lifts.",
    "Order online for delivery from our Campbellfield VIC warehouse to Sydney, Brisbane, Adelaide, Perth and regional Australia, with live courier freight rates at checkout, or collect free from our Melbourne counter at {address}.",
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
      title: "Live Freight Rates & Free Melbourne Click & Collect",
      content: "Freight is quoted live at checkout from Australian couriers, based on the weight, size and destination of your order, and the courier's estimated transit time is shown before you pay. Melbourne and Victorian workshops can also choose free Click & Collect from our Campbellfield warehouse, Monday to Friday.",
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
    ["Blogs", "/blogs"],
  ],
};
