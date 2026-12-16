export const COMPANY = {
  name: "Aurex Truck Parts Australia",
  legalName: "Aurex Panels Pty Limited",
  short: "Aurex",
  abn: "47 670 781 254",
  acn: "670 781 254",
  address: "77 Capital Link Drive, Campbellfield VIC 3061",
  phone: "+61 414 730 467",
  phoneHref: "tel:+61414730467",
  email: "info@aurextruckparts.com.au",
  // Trade counter and phones: weekdays only. Keep in step with openingHoursSpecification in index.html.
  hours: "Mon – Fri: 9:00 AM – 5:00 PM",
  tradingHours: [
    { label: "Mon – Fri", time: "9:00 AM – 5:00 PM" },
    { label: "Sat – Sun", time: "Closed" },
  ],
  freightStandard: 18,
  promise: "Shipped Australia-wide from Campbellfield VIC, with live freight rates at checkout.",
};

// Contact page local section (also written into the prerendered /contact HTML). Facts only, no response times.
export const CONTACT_LOCAL = {
  heading: "Truck parts in Campbellfield, Melbourne",
  paragraphs: [
  `Our trade counter at ${COMPANY.address} stocks truck body hardware, trailer parts, accessories and hydraulic tail lifts. Workshops, fleets and body builders in Melbourne's north can order online and choose Click and Collect, or visit the counter Monday to Friday, 9am to 5pm.`,
  `Not sure which part you need? Call ${COMPANY.phone} or send the part number, photos and measurements, and we will match it. Orders outside Victoria are sent Australia-wide by road freight, with freight quoted live at checkout.`,
  ],
};

// Homepage FAQ (also its FAQPage schema). Client's counter questions, Dec 2026.
// No delivery times, discounts or response-time promises here.
export const FAQS = [
  { q: "Can I pick up my order?", a: `Yes. Choose Click and Collect at checkout and collect from ${COMPANY.address}, Monday to Friday, 9am to 5pm. There is no freight charge, and you can pay at the counter when you collect.` },
  { q: "Can I come and see a product before I buy?", a: `Yes. Visit our Campbellfield counter Monday to Friday, 9am to 5pm. Call ${COMPANY.phone} first so we can have the part ready for you to look at, especially for tail lifts and large items.` },
  { q: "Do you deliver Australia-wide?", a: "Yes. We ship nationwide from Campbellfield VIC. Freight is quoted live at checkout by Australian couriers, based on the weight, size and destination postcode, and the courier's estimated transit time is shown before you pay. Very large or heavy items may need a separate freight quote." },
  { q: "Can I buy in bulk?", a: "Yes. Add the quantity you need in the cart, or contact us for a quote on larger quantities and fleet orders. Approved trade and fleet accounts can also buy on 30-day terms." },
  { q: "I need a part similar to one you sell. Can you help?", a: "Yes. Send us the part number, photos and measurements through the Contact page, or call us, and we will check whether we can supply it or an equivalent." },
  { q: "Are your tail lifts approved for use in Australia?", a: "Yes. Our tail lifts are Australian approved to AS/NZS 1418.8." },
  { q: "What if I need a tail lift for different requirements?", a: "We can help. Send a tail lift enquiry with your requirements: truck and body type, chassis, platform size, lifting capacity and voltage. Tail lifts are matched to each truck, so we quote them to suit." },
  { q: "How do I pick the right tail lift capacity?", a: "Tell us your body type, pallet weight and lift height. Most rigids suit 2T. Heavy pallet work suits 3T steel. Vans suit 1.5T aluminium. We confirm voltage and platform size before you order." },
];
