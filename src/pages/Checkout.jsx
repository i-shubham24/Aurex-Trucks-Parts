import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Edit2,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Truck,
  Wallet,
} from "lucide-react";
import { formatAUD } from "../data/products";
import { imgFor } from "../data/images";
import SafeImage from "../components/SafeImage";
import { useCart } from "../store/cart";
import { useAuth } from "../store/auth";
import { useSite } from "../store/site";
import { useNotification } from "../store/notification";
import { api, API_ON } from "../lib/api";
import { apiClient } from "../api/client";
import ThemeSelect from "../components/ThemeSelect";
import SuggestField from "../components/checkout/SuggestField";
import { calculateOrderTotals, tradeDiscountFor } from "../utils/pricing";
import {
  AU_STATES,
  editDistance,
  lookupLocalities,
  newPlacesSession,
  normSuburb,
  searchLocalities,
  stateForPostcode,
  streetAddressDetails,
  streetLookupOn,
  suggestStreetAddresses,
  titleCase,
} from "../utils/auAddress";

const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pcRx = /^\d{4}$/;

const PICKUP = "Click and Collect VIC";

// Transdirect courier keys ("tnt_road_express") as customer-facing names ("TNT Road Express").
const courierLabel = (key = "") =>
  String(key)
    .split("_")
    .filter(Boolean)
    .map((w) => (/^(tnt|dhl|ups|fedex)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ") || "our courier";

const digits = (v) => v.replace(/\D/g, "");

// Validates Australian mobile, landline, 1300/1800, or international phone numbers
const validatePhone = (raw) => {
  if (!raw || !String(raw).trim()) return false;
  const clean = String(raw).trim().replace(/[\s\-().]/g, "");
  // Australian mobile or landline with or without +61 or 0
  if (/^(\+?61|0)?[2-578]\d{8}$/.test(clean)) return true;
  // Australian 1300 / 1800 (10 digits)
  if (/^(1300|1800)\d{6}$/.test(clean)) return true;
  // Australian 13 (6 digits)
  if (/^13\d{4}$/.test(clean)) return true;
  // International phone (+ followed by 8 to 15 digits)
  if (/^\+\d{8,15}$/.test(clean)) return true;
  // General digits check
  const digitsOnly = clean.replace(/\D/g, "");
  return digitsOnly.length >= 8 && digitsOnly.length <= 15;
};

// Accepts spaces, dashes, brackets and a +61 / 61 prefix; returns the 0-leading AU form.
const normalisePhone = (v) => {
  const d = String(v || "").replace(/[\s\-().]/g, "");
  const intl = d.match(/^\+?610?([2-578]\d{8})$/);
  return intl ? `0${intl[1]}` : d;
};

// One place for the field rules, so a field turns red on submit and clears the moment it is fixed.
const validateCheckout = (f, ship, { deliveryBlocked = false, addrMismatch = false, deliveryPriced = true } = {}) => {
  const errs = {};
  if (!f.name.trim()) errs.name = "Enter your full name";
  if (!f.email.trim()) errs.email = "Enter your email for the receipt and tracking";
  else if (!emailRx.test(f.email.trim())) errs.email = "Enter a valid email address";
  if (!f.phone.trim()) errs.phone = "Enter a phone number for freight updates";
  else if (!validatePhone(f.phone)) errs.phone = "Enter a valid phone number, e.g. 0412 345 678";
  if (ship !== PICKUP) {
    if (!f.address.trim()) errs.address = "Enter the street address for delivery";
    if (!f.suburb.trim()) errs.suburb = "Enter the suburb";
    else if (addrMismatch) errs.suburb = "Pick the correct suburb from the suggestions below";
    if (!pcRx.test(f.postcode)) errs.postcode = "Enter a 4-digit postcode";
    else if (deliveryBlocked) errs.postcode = "No live courier price for this suburb & postcode";
    else if (!deliveryPriced && !errs.suburb) errs.postcode = "Wait for the live delivery price to load";
  }
  return errs;
};

function Field({ label, required, optional, error, hint, className = "", children }) {
  return (
    <div className={className}>
      <span className="mb-1.5 block text-[13px] font-bold text-ink">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
        {optional && <span className="ml-1 text-[12px] font-medium text-faint">(optional)</span>}
      </span>
      {children}
      {error ? (
        <p className="mt-1 text-xs font-semibold text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

function StepCard({ n, title, aside, children }) {
  return (
    <section className="rounded-xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(0,32,73,0.04)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
        <h2 className="flex items-center gap-3 text-lg font-extrabold text-ink">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-[13px] font-extrabold text-white">
            {n}
          </span>
          {title}
        </h2>
        {aside}
      </div>
      <div className="pt-5">{children}</div>
    </section>
  );
}

export default function Checkout() {
  const { lines, clear, setQty, remove } = useCart();
  const { user, openAuthModal, updateProfile, placeOrder } = useAuth();
  const { settings } = useSite();
  const { notify } = useNotification();
  const go = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [form, setForm] = useState({
    name: "",
    company: "",
    phone: "",
    email: "",
    address: "",
    suburb: "",
    state: "VIC",
    postcode: "",
    notes: "",
    hasForkliftOnSite: false,
  });
  // Free Click & Collect until the customer gives an address; delivery prices appear once it is filled.
  const [ship, setShip] = useState(PICKUP);
  const shipChosenRef = useRef(false);
  const [pay, setPay] = useState("Card");
  const [placing, setPlacing] = useState(false);
  const [err, setErr] = useState("");
  const [fieldErrs, setFieldErrs] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponErr, setCouponErr] = useState("");
  const [debouncedDest, setDebouncedDest] = useState({
    suburb: "",
    state: "VIC",
    postcode: "",
    hasForklift: false,
  });
  const placesSessionRef = useRef(newPlacesSession());
  const idemKeyRef = useRef(null);
  const itemsFingerprint = lines.map((l) => `${l.sku}:${l.qty}`).join("|");
  // Live freight is quoted for the cart as it settles, not on every +/- click: each quote is a
  // Transdirect call, and a stream of them leaves freight flicking back to "pending".
  const [quoteItems, setQuoteItems] = useState(() => ({ key: itemsFingerprint, items: lines.map((l) => ({ sku: l.sku, quantity: l.qty })) }));
  useEffect(() => {
    const t = setTimeout(() => {
      setQuoteItems({ key: itemsFingerprint, items: lines.map((l) => ({ sku: l.sku, quantity: l.qty })) });
    }, 500);
    return () => clearTimeout(t);
    // itemsFingerprint carries every change to lines that matters for the quote
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsFingerprint]);

  // Debounce delivery destination changes before quoting live Transdirect rates
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedDest({
        suburb: form.suburb || "",
        state: form.state || "VIC",
        postcode: form.postcode || "",
        hasForklift: Boolean(form.hasForkliftOnSite),
      });
    }, 400);
    return () => clearTimeout(t);
  }, [form.suburb, form.state, form.postcode, form.hasForkliftOnSite]);

  // Reset checkout Idempotency-Key whenever cart items, shipping, destination, payment method, or coupon change
  useEffect(() => {
    idemKeyRef.current = null;
  }, [itemsFingerprint, ship, pay, appliedCoupon?.code, debouncedDest.postcode, debouncedDest.suburb, debouncedDest.state, debouncedDest.hasForklift]);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));
  const set = (k) => (e) => update(k, e.target.value);

  const chooseShip = (id) => {
    shipChosenRef.current = true;
    setShip(id);
  };

  // Postcode decides the state (a VIC default left on an SA postcode got the wrong couriers and prices).
  const setPostcode = (raw) => {
    const pc = digits(raw).slice(0, 4);
    const st = stateForPostcode(pc);
    setForm((prev) => ({ ...prev, postcode: pc, ...(st ? { state: st } : {}) }));
    setAddrFix(null);
  };

  const pickLocality = (loc) => {
    setForm((prev) => ({ ...prev, suburb: titleCase(loc.suburb), state: loc.state, postcode: loc.postcode }));
    setAddrFix(null);
  };

  const loadLocalities = async (q) =>
    (await searchLocalities(q)).map((l) => ({
      key: `${l.suburb}|${l.state}|${l.postcode}`,
      main: titleCase(l.suburb),
      secondary: `${l.state} ${l.postcode}`,
      value: l,
    }));

  const loadStreets = async (q) =>
    (await suggestStreetAddresses(q, placesSessionRef.current)).map((s) => ({
      key: s.placeId,
      main: s.main,
      secondary: s.secondary,
      value: s,
    }));

  const pickStreet = async (s) => {
    update("address", s.main);
    const session = placesSessionRef.current;
    placesSessionRef.current = newPlacesSession();
    try {
      const a = await streetAddressDetails(s.placeId, session);
      if (!a || (a.country && a.country !== "AU")) return;
      setForm((prev) => ({
        ...prev,
        address: a.hasStreetNumber && a.street ? a.street : s.main,
        suburb: a.suburb || prev.suburb,
        state: AU_STATES.some((x) => x.value === a.state) ? a.state : prev.state,
        postcode: pcRx.test(a.postcode) ? a.postcode : prev.postcode,
      }));
    } catch {
      /* keep what the customer picked; they can finish the suburb by hand */
    }
  };

  // Handle returning from Stripe if user canceled payment
  useEffect(() => {
    const isCanceled = searchParams.get("payment_canceled");
    const canceledOrder = searchParams.get("orderNumber");
    // Signed token from Stripe's cancel URL; the API needs it to cancel a guest's order.
    const cancelToken = searchParams.get("ct");
    if (isCanceled === "true") {
      if (canceledOrder && API_ON) {
        api.post("/payments/cancel-order", { orderNumber: canceledOrder, cancelToken: cancelToken || undefined }).catch(() => {});
      }
      try {
        const stored = JSON.parse(localStorage.getItem("aurex_orders") || "[]");
        const updated = stored.map((o) =>
          o.orderNumber === canceledOrder || o.id === canceledOrder
            ? { ...o, status: "Payment failed", paymentStatus: "CANCELLED" }
            : o
        );
        localStorage.setItem("aurex_orders", JSON.stringify(updated));
      } catch {}

      notify.info({
        kicker: "PAYMENT INCOMPLETE",
        title: "Payment Was Not Completed",
        message: "Your items remain safely in your cart. You can review your details and try again.",
        duration: 6000,
      });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, notify]);

  // Query saved addresses from the profile API when user is logged in
  const { data: addressData } = useQuery({
    queryKey: ["user-addresses", user?.id || user?._id],
    queryFn: async () => {
      if (!user) return [];
      try {
        const res = await apiClient.get("/addresses");
        return res?.data?.addresses || [];
      } catch {
        return [];
      }
    },
    enabled: !!user,
  });

  // Determine saved address from profile or API
  const savedAddress = useMemo(() => {
    if (!user) return null;
    const defaultFromApi = addressData?.find?.((a) => a.isDefault) || addressData?.[0];
    const profileAddr = user.shippingAddress || user.address;
    const candidate = defaultFromApi || profileAddr;

    // A past Click & Collect order saved the depot as the "address": that is not the customer's.
    const line1 = candidate?.addressLine1 || candidate?.address || candidate?.streetAddress || "";
    if (candidate && line1 && !/^click and collect$/i.test(line1.trim())) {
      return {
        name:
          candidate.fullName ||
          candidate.name ||
          user.name ||
          `${user.firstName || ""} ${user.lastName || ""}`.trim(),
        phone: candidate.phone || user.phone || "",
        email: candidate.email || user.email || "",
        company: candidate.companyName || user.companyName || "",
        address: line1,
        suburb: candidate.suburbOrCity || candidate.suburb || "",
        state: candidate.state || "VIC",
        postcode: candidate.postalCode || candidate.postcode || "",
        notes: candidate.deliveryInstructions || candidate.notes || "",
      };
    }
    return null;
  }, [user, addressData]);

  // Pre-fill form when user logs in or saved address loads
  useEffect(() => {
    if (!user) return;
    if (savedAddress) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || savedAddress.name,
        email: prev.email || savedAddress.email,
        phone: prev.phone || savedAddress.phone,
        address: prev.address || savedAddress.address,
        suburb: prev.suburb || savedAddress.suburb,
        // state always has a value ("VIC"), so take the saved one whenever the address is filled from it
        state: prev.address ? prev.state : savedAddress.state || prev.state,
        postcode: prev.postcode || savedAddress.postcode,
        notes: prev.notes || savedAddress.notes,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || `${user.firstName || ""} ${user.lastName || ""}`.trim(),
        email: prev.email || user.email || "",
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user, savedAddress]);

  const { data: payConfig } = useQuery({
    queryKey: ["payment-config"],
    queryFn: () => apiClient.get("/payments/config").then((r) => r?.data || {}),
    staleTime: 5 * 60 * 1000,
  });
  const cardEnabled = Boolean(payConfig?.card?.enabled);

  // Check the suburb really is in that postcode (the courier's own list) before asking for prices:
  // a misspelt suburb or wrong postcode gets no courier price at all.
  const destPcValid = /^\d{4}$/.test(debouncedDest.postcode);
  const destSuburb = normSuburb(debouncedDest.suburb);
  const { data: pcLookup, isFetching: pcLookupFetching, isError: pcLookupError } = useQuery({
    queryKey: ["localities", debouncedDest.postcode],
    queryFn: () => lookupLocalities(debouncedDest.postcode),
    enabled: API_ON && destPcValid,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
  const pcList = pcLookup?.list || [];
  const exactLocality = destSuburb ? pcList.find((l) => normSuburb(l.suburb) === destSuburb) : null;
  // ok: suburb is in that postcode. unverified: the list could not be checked (an outage must not block orders).
  const addrStatus =
    !destPcValid || destSuburb.length < 2
      ? "incomplete"
      : pcLookupFetching && !pcLookup
      ? "checking"
      : pcLookupError || pcLookup?.ok === false
      ? "unverified"
      : exactLocality
      ? "ok"
      : "mismatch";

  // For a mismatch, also look the typed name up across all postcodes ("Mickleham" typed with 3063).
  const namePrefix = destSuburb.slice(0, 4).trim();
  const { data: nameLookup } = useQuery({
    queryKey: ["localities", namePrefix],
    queryFn: () => lookupLocalities(namePrefix),
    enabled: API_ON && addrStatus === "mismatch" && namePrefix.length >= 3,
    staleTime: 24 * 60 * 60 * 1000,
  });
  const addrSuggestions = (() => {
    if (addrStatus !== "mismatch") return [];
    const seen = new Set();
    const scored = [
      ...pcList.map((l) => ({ ...l, d: editDistance(normSuburb(l.suburb), destSuburb) })),
      ...(nameLookup?.list || []).map((l) => ({ ...l, d: editDistance(normSuburb(l.suburb), destSuburb) + 1 })),
    ];
    return scored
      .filter((l) => {
        const k = `${l.suburb}|${l.state}|${l.postcode}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => a.d - b.d)
      .slice(0, 6);
  })();

  // A small typo with one clear match in that postcode is corrected for the customer ("Mickelham" -> "Mickleham").
  const [addrFix, setAddrFix] = useState(null);
  useEffect(() => {
    if (addrStatus !== "mismatch" || !pcList.length) return;
    const ranked = pcList
      .map((l) => ({ l, d: editDistance(normSuburb(l.suburb), destSuburb) }))
      .sort((a, b) => a.d - b.d);
    const [best, next] = ranked;
    const maxDistance = destSuburb.length >= 6 ? 2 : 1;
    if (!best || best.d > maxDistance || (next && next.d === best.d)) return;
    const typed = debouncedDest.suburb.trim();
    setForm((prev) =>
      normSuburb(prev.suburb) === destSuburb && prev.postcode === debouncedDest.postcode
        ? { ...prev, suburb: titleCase(best.l.suburb), state: best.l.state }
        : prev
    );
    setAddrFix({ from: typed, to: `${titleCase(best.l.suburb)} ${best.l.state} ${best.l.postcode}` });
    // pcList comes from pcLookup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addrStatus, pcLookup, destSuburb, debouncedDest.postcode]);

  // The courier list knows the state for a suburb + postcode: keep the State box in line with it.
  useEffect(() => {
    if (exactLocality && exactLocality.state !== form.state) {
      setForm((prev) => ({ ...prev, state: exactLocality.state }));
    }
  }, [exactLocality, form.state]);

  const hasLocalPickupOnly = lines.some((l) => Boolean(l.pickupOnly || l.rawProduct?.pickupOnly));
  const canQuoteLive = API_ON && lines.length > 0 && !hasLocalPickupOnly && (addrStatus === "ok" || addrStatus === "unverified");

  const {
    data: liveFreight,
    isFetching: freightQuoteFetching,
    isError: freightError,
    refetch: refetchFreight,
  } = useQuery({
    queryKey: [
      "checkout-shipping-quotes",
      quoteItems.key,
      debouncedDest.postcode,
      debouncedDest.suburb.trim().toUpperCase(),
      debouncedDest.state,
      debouncedDest.hasForklift,
    ],
    queryFn: () =>
      api.post("/shipping/quotes", {
        items: quoteItems.items,
        receiver: {
          address: form.address || "1 Main Street",
          suburb: debouncedDest.suburb.trim(),
          state: debouncedDest.state,
          postcode: debouncedDest.postcode,
          companyName: form.company || undefined,
        },
        hasForklift: Boolean(debouncedDest.hasForklift),
      }),
    enabled: canQuoteLive,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });

  // Also "calculating" while the cart has changed but its new quote has not been asked for yet:
  // the quote on screen is for the old quantities, so it must not be shown or paid as current.
  const freightFetching = freightQuoteFetching || (canQuoteLive && quoteItems.key !== itemsFingerprint);
  const serverPickupOnly = Boolean(liveFreight?.pickupOnly || liveFreight?.data?.pickupOnly);
  const hasPickupOnlyItem = hasLocalPickupOnly || serverPickupOnly;
  const liveTiers = hasPickupOnlyItem ? null : (liveFreight?.tiers || liveFreight?.data?.tiers || null);
  const destLabel = canQuoteLive ? `${debouncedDest.suburb.trim().toUpperCase()} ${debouncedDest.state} ${debouncedDest.postcode}` : "";
  // Live quotes came back but no courier beats Standard on speed, so there is no Express tier.
  const expressUnavailable = !hasPickupOnlyItem && Boolean(liveTiers?.standard) && !liveTiers?.express;
  // Delivery is only sold at a live courier price (no flat-fee fallback): if no courier prices this
  // address, delivery shows as unavailable and the order can't be placed as delivery.
  const deliveryBlocked = !hasPickupOnlyItem && canQuoteLive && !freightFetching && (freightError || (Boolean(liveFreight) && !liveTiers));
  const shipWeightKg = Number(liveFreight?.totalWeightKg ?? liveFreight?.data?.totalWeightKg) || 0;

  // Any pickupOnly product in the cart disables courier delivery for the whole order and selects Click & Collect.
  useEffect(() => {
    if (hasPickupOnlyItem && ship !== PICKUP) {
      shipChosenRef.current = false;
      setShip(PICKUP);
    }
  }, [hasPickupOnlyItem, ship]);

  useEffect(() => {
    if (!deliveryBlocked && expressUnavailable && ship === "Express priority") setShip("Standard road");
  }, [deliveryBlocked, expressUnavailable, ship]);

  // The customer filled an address and a live price came back: offer delivery as the choice,
  // unless they already picked a method themselves.
  useEffect(() => {
    if (!hasPickupOnlyItem && !shipChosenRef.current && ship === PICKUP && canQuoteLive && !freightFetching && liveTiers?.standard) {
      setShip("Standard road");
    }
  }, [hasPickupOnlyItem, ship, canQuoteLive, freightFetching, liveTiers]);

  const blockedDesc = freightError
    ? "We couldn't reach the courier system just now. Try again in a moment, or choose Click & Collect."
    : `No courier could price delivery to ${destLabel}. Check the street address, suburb and postcode, choose Click & Collect, or contact us for a freight quote.`;

  const SHIP = [
    {
      id: PICKUP,
      name: "Click & Collect",
      sub: "Campbellfield VIC",
      price: 0,
      courier: "",
      service: "",
      estimate: "Mon–Fri, 9am–5pm",
      desc: "Pick up your order free from our Campbellfield warehouse.",
    },
    {
      id: "Standard road",
      name: "Standard Delivery",
      sub: liveTiers?.standard ? courierLabel(liveTiers.standard.courier) : "Road freight",
      price: liveTiers?.standard?.price ?? null,
      courier: liveTiers?.standard?.courier || "",
      service: liveTiers?.standard?.service || "",
      blocked: deliveryBlocked,
      estimate: deliveryBlocked ? "" : liveTiers?.standard?.estimate || "",
      desc: liveTiers?.standard
        ? /hour/i.test(liveTiers.standard.estimate || "")
          ? `Same-day courier to ${destLabel}.`
          : `Live courier rate to ${destLabel}.`
        : deliveryBlocked
        ? blockedDesc
        : "Enter your suburb and postcode above for the live courier price.",
    },
    {
      id: "Express priority",
      name: "Express Delivery",
      sub: liveTiers?.express ? courierLabel(liveTiers.express.courier) : "Fastest courier",
      price: liveTiers?.express?.price ?? null,
      courier: liveTiers?.express?.courier || "",
      service: liveTiers?.express?.service || "",
      unavailable: expressUnavailable && !deliveryBlocked,
      blocked: deliveryBlocked,
      estimate: expressUnavailable || deliveryBlocked ? "" : liveTiers?.express?.estimate || "",
      desc: liveTiers?.express
        ? `Faster courier to ${destLabel}.`
        : deliveryBlocked
        ? blockedDesc
        : expressUnavailable
        ? `Not available to ${destLabel}: Standard is already the fastest courier for this order.`
        : "Enter your suburb and postcode above for the live courier price.",
    },
  ];

  const shipOpt = SHIP.find((s) => s.id === ship) || SHIP[0];
  // Delivery options appear once there is an address to price them for (or the customer already chose one),
  // unless the cart contains a pickup-only item.
  const showDelivery = !hasPickupOnlyItem && (canQuoteLive || ship !== PICKUP);
  // Heavy/bulky items require a live quote and never fall back to the small-parcel flat fee.
  const isHeavyCart =
    lines.some((l) => {
      const sc = String(l.shippingClass || l.rawProduct?.shippingClass || "").toUpperCase();
      const len = Number(l.lengthCm ?? l.rawProduct?.dimensions?.lengthCm) || 0;
      const unitKg = Number(l.weightKg ?? l.rawProduct?.dimensions?.weightKg) || 0;
      const qty = Number(l.qty ?? l.quantity) || 1;
      return (
        sc === "PALLET_HEAVY" ||
        sc === "OVERSIZED_BULKY" ||
        sc.includes("PALLET") ||
        sc.includes("OVERSIZED") ||
        sc.includes("BULKY") ||
        len >= 250 ||
        unitKg * qty > 40
      );
    }) ||
    lines.reduce((sum, l) => {
      const unitKg = Number(l.weightKg ?? l.rawProduct?.dimensions?.weightKg) || 0;
      const qty = Number(l.qty ?? l.quantity) || 1;
      return sum + unitKg * qty;
    }, 0) > 40;
  const freightPendingQuote = shipOpt.id !== PICKUP && shipOpt.price == null;
  const deliveryPriced = shipOpt.id === PICKUP || (shipOpt.price != null && !freightFetching && !shipOpt.blocked);
  void isHeavyCart;

  // After a submit attempt, re-check as the customer types: a fixed field clears straight away.
  const checkState = { deliveryBlocked, addrMismatch: addrStatus === "mismatch", deliveryPriced };
  useEffect(() => {
    if (!submitted) return;
    const errs = validateCheckout(form, ship, checkState);
    setFieldErrs(errs);
    if (Object.keys(errs).length === 0) setErr("");
    // checkState is rebuilt every render from the three values below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, form, ship, deliveryBlocked, addrStatus, deliveryPriced]);
  // Same rules as the server (trade discount, live Transdirect quote or fallback rate,
  // core deposits), so the total shown is the total charged.
  const tradeDiscountPercent = tradeDiscountFor(user);
  const customShippingFee = shipOpt.id === PICKUP || freightPendingQuote ? 0 : shipOpt.price;
  const totals = calculateOrderTotals({
    lines,
    shippingMethod: shipOpt.id,
    tradeDiscountPercent,
    settings,
    coupon: appliedCoupon,
    customShippingFee,
  });
  const shipFee = totals.shippingFee;
  const grand = totals.grandTotal;
  // Until a heavy cart has a live freight quote, the total cannot include freight: say so rather than show a lower total.
  const grandLabel = freightPendingQuote ? `${formatAUD(grand)} + freight` : formatAUD(grand);

  const applyCouponCode = async (rawCode, silent = false) => {
    const code = (rawCode || "").trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    setCouponErr("");
    try {
      const res = await api.post("/coupons/validate", { code, cartSubtotal: totals.subtotal });
      const coup = res?.data?.coupon || res?.coupon;
      if (!coup) throw new Error("Invalid or expired coupon code");
      setAppliedCoupon(coup);
      setCouponInput(coup.code);
      localStorage.setItem("aurex_applied_coupon", coup.code);
      if (!silent) {
        const discountText =
          coup.discountType === "FIXED" ? `$${coup.discountValue} off` : `${coup.discountValue}% off`;
        notify.info({
          kicker: "COUPON APPLIED",
          title: "Promo Code Applied",
          message: `Coupon ${coup.code} applied (${discountText}).`,
          duration: 4000,
        });
      }
    } catch (err) {
      if (silent) {
        localStorage.removeItem("aurex_applied_coupon");
        return;
      }
      setCouponErr(err.message || "Invalid or expired coupon code");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponErr("");
    localStorage.removeItem("aurex_applied_coupon");
  };

  useEffect(() => {
    const qCoupon = searchParams.get("coupon") || searchParams.get("promo");
    const saved = qCoupon || localStorage.getItem("aurex_applied_coupon");
    if (saved && !appliedCoupon) {
      applyCouponCode(saved, true);
    }
  }, [searchParams]);

  if (lines.length === 0)
    return (
      <main className="mx-auto max-w-xl px-4 py-14 text-center">
        <Truck size={36} className="mx-auto text-faint" />
        <h1 className="mt-3 text-2xl font-extrabold">Your cart is empty</h1>
        <p className="mt-1 text-sm text-steel">Add some lines first, then come back to check out.</p>
        <Link
          to="/shop"
          className="mt-5 inline-block rounded bg-gold px-6 py-3 text-sm font-bold text-ink transition-colors hover:bg-navy hover:text-white"
        >
          Shop All Products
        </Link>
      </main>
    );

  const PAYMENTS = [
    cardEnabled && {
      id: "Card",
      name: "Credit / Debit Card",
      badge: "INSTANT CONFIRMATION",
      desc: "Visa, Mastercard, AMEX & Apple Pay on 256-bit secure Stripe checkout.",
      icon: CreditCard,
    },
    {
      id: "Bank transfer",
      name: "Direct Bank Transfer (EFT)",
      badge: "BUSINESS EFT",
      desc: "NAB account details provided upon confirmation. Items dispatched once funds settle.",
      icon: Landmark,
    },
    ship === PICKUP && {
      id: "Pay on pickup",
      name: "Pay on Pickup (Campbellfield)",
      badge: "COUNTER COLLECTION",
      desc: "Pay by Card or Cash when collecting from 77 Capital Link Drive, Campbellfield.",
      icon: Wallet,
    },
    {
      id: "30 day fleet terms",
      name: "30-Day Commercial Account",
      badge: user?.isTradeApproved ? "TRADE ACCOUNT" : "TRADE ONLY",
      desc: user?.isTradeApproved
        ? "Charged to your registered 30-day commercial fleet account."
        : "Approved fleet & workshop trade accounts only.",
      icon: Truck,
      disabled: !user?.isTradeApproved,
    },
  ].filter(Boolean);

  const payId = PAYMENTS.some((m) => m.id === pay && !m.disabled) ? pay : (cardEnabled ? "Card" : "Bank transfer");
  const input = (bad) =>
    `h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-ink outline-none placeholder:text-faint/80 transition focus:ring-2 ${
      bad ? "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200" : "border-line-dark focus:border-navy focus:ring-gold/30"
    }`;

  const place = async (e) => {
    e.preventDefault();

    const phone = normalisePhone(form.phone);
    const errs = validateCheckout(form, ship, checkState);
    setSubmitted(true);
    setFieldErrs(errs);
    if (Object.keys(errs).length) {
      const onlyBlocked = Object.keys(errs).length === 1 && deliveryBlocked && errs.postcode;
      setErr(onlyBlocked ? blockedDesc : "Please check the highlighted fields below and try again.");
      setIsEditingAddress(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErr("");

    // Click & Collect orders carry the depot, never an address the customer typed (the API reads
    // `suburb`/`postcode` before `suburbOrCity`/`postalCode`, so both spellings are set).
    const details = {
      ...form,
      phone,
      companyName: form.company || undefined,
      ...(ship === PICKUP
        ? {
            address: "Click and Collect",
            addressLine1: "Click and Collect",
            suburb: "Campbellfield",
            suburbOrCity: "Campbellfield",
            state: "VIC",
            postcode: "3061",
            postalCode: "3061",
            hasForkliftOnSite: false,
          }
        : {
            addressLine1: form.address,
            suburbOrCity: form.suburb,
            postalCode: form.postcode,
          }),
    };

    if (placing) return;
    setPlacing(true);

    // Save the customer's own address to their profile (not the depot, for Click & Collect)
    if (user && updateProfile && ship !== PICKUP) {
      try {
        await updateProfile({
          address: { ...details },
          shippingAddress: { ...details },
        });
      } catch (saveErr) {
        console.warn("Could not save address to profile:", saveErr);
      }
    }

    if (!idemKeyRef.current) {
      try {
        idemKeyRef.current = crypto.randomUUID ? crypto.randomUUID() : `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      } catch {
        idemKeyRef.current = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      }
    }

    const order = await placeOrder({
      items: lines.map((l) => ({ sku: l.sku, name: l.name, price: l.price, qty: l.qty })),
      subtotal: totals.subtotal,
      discount: totals.totalDiscount,
      promoCode: appliedCoupon?.code || null,
      shipping: shipOpt.id,
      shippingFee: shipFee,
      transdirectBookingId: shipOpt.id !== PICKUP ? (liveTiers?.bookingId || liveFreight?.bookingId || undefined) : undefined,
      transdirectCourier: shipOpt.id !== PICKUP ? (shipOpt.courier || undefined) : undefined,
      payment: payId,
      total: grand,
      address: details,
      isGuest: !user,
      guestEmail: !user ? details.email : undefined,
      idempotencyKey: idemKeyRef.current
    });

    if (!order) {
      setPlacing(false);
      return;
    }
    idemKeyRef.current = null;

    // Persist in guest orders so user can always track it when returning
    try {
      const orderId = order.orderNumber || order.ref || order.id;
      const guestOrders = JSON.parse(localStorage.getItem("aurex_guest_orders") || "[]");
      const updatedGuest = [order, ...guestOrders.filter((o) => (o.orderNumber || o.ref || o.id) !== orderId)];
      localStorage.setItem("aurex_guest_orders", JSON.stringify(updatedGuest));
      localStorage.setItem("aurex_last_guest_email", details.email);

      const generalOrders = JSON.parse(localStorage.getItem("aurex_orders") || "[]");
      const updatedGeneral = [order, ...generalOrders.filter((o) => (o.orderNumber || o.ref || o.id) !== orderId)];
      localStorage.setItem("aurex_orders", JSON.stringify(updatedGeneral));
    } catch {}

    if (API_ON && payId === "Card") {
      try {
        const orderRef = order.orderNumber || order.ref || order.id;
        const res = await api.post("/payments/create-checkout-session", {
          ref: orderRef,
          ...(!user && details.email ? { email: details.email } : {})
        });
        if (res?.url) {
          // Keep cart intact so if user cancels or navigates back, their cart is NOT empty!
          // The cart will be cleared on OrderSuccess only when payment is confirmed.
          window.location.href = res.url;
          return;
        }
      } catch (stripeErr) {
        console.error("Stripe session error:", stripeErr);
        notify.info({
          kicker: "STRIPE PAYMENT",
          title: "Payment Error",
          message: stripeErr?.message || "Could not initialize Stripe Checkout. Please try again.",
        });
        setPlacing(false);
        return;
      }
    }

    const charged = order.total ?? grand;
    notify.success({
      kicker: "ORDER RECEIVED",
      title: "Order Placed Successfully!",
      message: `Order #${order.id} for ${formatAUD(charged)}.`,
      icon: "order",
      action: { label: "Track Order", url: `/track?id=${order.id}` },
      duration: 5000,
      sound: true,
    });
    clear();
    setPlacing(false);
    go(`/order-success/${order.id}`);
  };

  const showAddressCard = savedAddress && !isEditingAddress;
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const freightCell =
    shipOpt.id === PICKUP
      ? "FREE"
      : shipOpt.unavailable || shipOpt.blocked
      ? "Unavailable"
      : freightFetching && canQuoteLive
      ? "Calculating…"
      : freightPendingQuote
      ? "Enter address"
      : formatAUD(shipFee);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <p className="text-[12px] text-faint">
        <Link to="/" className="hover:text-navy hover:underline">
          Home
        </Link>{" "}
        / <span className="font-semibold text-ink">Checkout</span>
      </p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Checkout</h1>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <Lock size={13} /> Secure checkout
        </span>
      </div>

      {err && (
        <p className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">
          {err}
        </p>
      )}

      <form
        onSubmit={place}
        // Enter in a text box (e.g. to pick an address) must never place the order: only the Pay button does.
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.target instanceof HTMLInputElement && !["submit", "button"].includes(e.target.type)) {
            e.preventDefault();
          }
        }}
        noValidate
        className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"
      >
        <div className="grid gap-6">
          {/* 1. CONTACT */}
          <StepCard
            n={1}
            title="Contact details"
            aside={
              !user ? (
                <button
                  type="button"
                  onClick={() => openAuthModal?.("login")}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-navy hover:underline"
                >
                  <Lock size={12} /> Have an account? Log in
                </button>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 size={12} /> Signed in
                </span>
              )
            }
          >
            {!user && (
              <p className="mb-4 text-xs text-steel">
                <span className="mr-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800">
                  Guest checkout
                </span>
                No account needed. Your receipt and tax invoice go to your email.
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" required error={fieldErrs.name}>
                <input
                  value={form.name}
                  onChange={set("name")}
                  maxLength={80}
                  placeholder="e.g. John Smith"
                  aria-label="Full name"
                  aria-invalid={Boolean(fieldErrs.name)}
                  autoComplete="name"
                  className={input(fieldErrs.name)}
                />
              </Field>
              <Field label="Phone" required error={fieldErrs.phone}>
                <input
                  value={form.phone}
                  onChange={set("phone")}
                  maxLength={20}
                  placeholder="04XX XXX XXX"
                  aria-label="Phone"
                  aria-invalid={Boolean(fieldErrs.phone)}
                  type="tel"
                  autoComplete="tel"
                  className={input(fieldErrs.phone)}
                />
              </Field>
              <Field label="Email" required error={fieldErrs.email} className="sm:col-span-2">
                <input
                  value={form.email}
                  onChange={set("email")}
                  type="email"
                  maxLength={120}
                  placeholder="For your receipt and order tracking"
                  aria-label="Email for receipt and tracking"
                  aria-invalid={Boolean(fieldErrs.email)}
                  autoComplete="email"
                  className={input(fieldErrs.email)}
                />
              </Field>
              <Field label="Company or workshop" optional className="sm:col-span-2">
                <input
                  value={form.company}
                  onChange={set("company")}
                  maxLength={100}
                  placeholder="Business name for the invoice"
                  aria-label="Company or Workshop name (optional)"
                  autoComplete="organization"
                  className={input(false)}
                />
              </Field>
            </div>
          </StepCard>

          {/* 2. DELIVERY OR PICKUP */}
          <StepCard
            n={2}
            title="Delivery or pickup"
            aside={
              freightFetching && canQuoteLive ? (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-steel">
                  <Loader2 size={13} className="animate-spin" /> Getting courier prices…
                </span>
              ) : null
            }
          >
            {/* Address */}
            {showAddressCard ? (
              <div className="rounded-lg border border-emerald-600/30 bg-emerald-50/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                    <CheckCircle2 size={15} className="text-emerald-600" /> Saved delivery address
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingAddress(true)}
                    className="flex cursor-pointer items-center gap-1 text-xs font-bold text-navy underline hover:text-ink"
                  >
                    <Edit2 size={12} /> Change
                  </button>
                </div>
                <p className="mt-2 text-sm text-steel">
                  {form.address}, {form.suburb} {form.state} {form.postcode}
                </p>
              </div>
            ) : (
              <div>
                <p className="mb-3 text-xs text-steel">
                  {hasPickupOnlyItem ? (
                    <>
                      <span className="font-bold text-ink">Pickup-only cart.</span> This order collects free from Campbellfield VIC — delivery address is optional.
                    </>
                  ) : (
                    <>
                      <span className="font-bold text-ink">Delivery address.</span> Fill it in to see courier prices. Collecting from
                      Campbellfield? You can leave it blank.
                    </>
                  )}
                </p>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
                  <Field
                    label="Street address"
                    required={ship !== PICKUP}
                    error={fieldErrs.address}
                    className="col-span-2 sm:col-span-6"
                  >
                    <SuggestField
                      value={form.address}
                      onChange={(v) => update("address", v)}
                      onPick={pickStreet}
                      load={loadStreets}
                      minChars={4}
                      footer={streetLookupOn() ? "Powered by Google" : null}
                      maxLength={120}
                      placeholder="Start typing, e.g. 63 Capital Link Drive"
                      aria-label="Street address"
                      aria-invalid={Boolean(fieldErrs.address)}
                      autoComplete="address-line1"
                      inputClassName={input(fieldErrs.address)}
                    />
                  </Field>
                  <Field label="Suburb" required={ship !== PICKUP} error={fieldErrs.suburb} className="col-span-2 sm:col-span-3">
                    <SuggestField
                      value={form.suburb}
                      onChange={(v) => {
                        update("suburb", v);
                        setAddrFix(null);
                      }}
                      onPick={pickLocality}
                      load={loadLocalities}
                      minChars={2}
                      maxLength={60}
                      placeholder="Start typing your suburb"
                      aria-label="Suburb"
                      aria-invalid={Boolean(fieldErrs.suburb)}
                      autoComplete="address-level2"
                      inputClassName={input(fieldErrs.suburb)}
                    />
                  </Field>
                  <Field label="State" required={ship !== PICKUP} className="col-span-1 sm:col-span-2">
                    <ThemeSelect
                      value={form.state}
                      onChange={(v) => update("state", v)}
                      options={AU_STATES}
                      label="State"
                      className="[&>button]:rounded-lg [&>button]:text-sm"
                    />
                  </Field>
                  <Field label="Postcode" required={ship !== PICKUP} error={fieldErrs.postcode} className="col-span-1 sm:col-span-1">
                    <SuggestField
                      value={form.postcode}
                      onChange={setPostcode}
                      onPick={pickLocality}
                      load={loadLocalities}
                      minChars={4}
                      menuClassName="right-0 w-[min(280px,85vw)]"
                      placeholder="0000"
                      aria-label="Postcode"
                      aria-invalid={Boolean(fieldErrs.postcode)}
                      inputMode="numeric"
                      autoComplete="postal-code"
                      inputClassName={input(fieldErrs.postcode)}
                    />
                  </Field>
                </div>
                {savedAddress && (
                  <div className="mt-2 text-right">
                    <button
                      type="button"
                      onClick={() => setIsEditingAddress(false)}
                      className="cursor-pointer text-xs font-bold text-steel hover:underline"
                    >
                      Use saved address
                    </button>
                  </div>
                )}
              </div>
            )}

            {addrStatus === "checking" && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-steel">
                <Loader2 size={13} className="animate-spin" /> Checking suburb and postcode…
              </p>
            )}
            {addrStatus === "ok" && addrFix && (
              <p className="mt-3 flex items-center gap-1.5 rounded-md bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 size={14} className="shrink-0" /> We corrected “{addrFix.from}” to {addrFix.to}.
              </p>
            )}
            {addrStatus === "mismatch" && (
              <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950" role="status">
                <p className="font-bold">
                  {pcList.length
                    ? `We can't find “${debouncedDest.suburb.trim()}” in postcode ${debouncedDest.postcode}.`
                    : `Postcode ${debouncedDest.postcode} isn't a delivery postcode.`}{" "}
                  Couriers can only price a real suburb and postcode.
                </p>
                {addrSuggestions.length > 0 ? (
                  <>
                    <p className="mt-2 font-semibold">Did you mean:</p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {addrSuggestions.map((l) => (
                        <button
                          key={`${l.suburb}|${l.state}|${l.postcode}`}
                          type="button"
                          onClick={() => pickLocality(l)}
                          className="cursor-pointer rounded-full border border-amber-400 bg-white px-3 py-1 font-bold text-ink transition hover:border-navy hover:text-navy"
                        >
                          {titleCase(l.suburb)} {l.state} {l.postcode}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="mt-1">Check the spelling, or start typing the suburb and pick it from the list.</p>
                )}
              </div>
            )}

            {/* Options */}
            <p className="mb-2.5 mt-6 text-[13px] font-bold text-ink">Choose how to get your order</p>
            <div className="grid gap-3" role="radiogroup" aria-label="Delivery or pickup">
              {/* Express is left out when no courier is faster than Standard: a greyed-out card looks broken */}
              {SHIP.filter((s) => (s.id === PICKUP || showDelivery) && !s.unavailable).map((s) => {
                const isSelected = ship === s.id;
                const disabled = Boolean(s.unavailable);
                const Icon = s.id === PICKUP ? Store : Truck;
                const priceCell =
                  s.id === PICKUP ? (
                    <span className="font-extrabold text-emerald-700">FREE</span>
                  ) : s.unavailable || s.blocked ? (
                    <span className="text-xs font-bold text-steel">Unavailable</span>
                  ) : freightFetching && canQuoteLive ? (
                    <Loader2 size={15} className="animate-spin text-steel" />
                  ) : s.price == null ? (
                    <span className="text-xs font-bold text-steel">Enter address</span>
                  ) : (
                    formatAUD(s.price)
                  );
                return (
                  <label
                    key={s.id}
                    className={`relative flex items-start gap-3.5 rounded-lg border p-4 transition ${
                      disabled
                        ? "cursor-not-allowed border-line bg-mist/40 opacity-60"
                        : isSelected
                        ? "cursor-pointer border-navy bg-navy/[0.03] ring-2 ring-navy/15"
                        : "cursor-pointer border-line hover:border-line-dark hover:bg-mist/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="shippingMethod"
                      value={s.id}
                      checked={isSelected}
                      disabled={disabled}
                      onChange={() => !disabled && chooseShip(s.id)}
                      className="mt-1 h-4 w-4 cursor-pointer accent-navy disabled:cursor-not-allowed"
                    />
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                        s.id === PICKUP ? "bg-emerald-50 text-emerald-700" : "bg-mist text-navy"
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span>
                          <span className="block text-sm font-extrabold text-ink">{s.name}</span>
                          <span className="block text-[11px] font-semibold text-faint">{s.sub}</span>
                        </span>
                        <span className="tabular shrink-0 text-sm font-extrabold text-navy">{priceCell}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-steel">{s.desc}</p>
                      {s.estimate && (
                        <span className="mt-2 inline-flex items-center gap-1 rounded bg-mist px-2 py-0.5 text-[11px] font-bold text-faint">
                          <Clock size={11} /> {s.estimate}
                        </span>
                      )}
                      {s.id === PICKUP && isSelected && (
                        <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-300/60 bg-amber-50/70 p-3 text-xs text-amber-950">
                          <MapPin size={15} className="mt-0.5 shrink-0 text-amber-700" />
                          <span>
                            <strong>77 Capital Link Drive, Campbellfield VIC 3061.</strong> Trade counter open Monday to
                            Friday, 9am to 5pm. Bring your order number when you collect.
                          </span>
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}

              {!showDelivery && (
                <div className={`flex items-start gap-3.5 rounded-lg border p-4 ${hasPickupOnlyItem ? "border-amber-300 bg-amber-50/70" : "border-dashed border-line-dark"}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${hasPickupOnlyItem ? "bg-amber-100 text-amber-800" : "bg-mist text-faint"}`}>
                    <Truck size={18} />
                  </span>
                  <div>
                    <p className={`text-sm font-extrabold ${hasPickupOnlyItem ? "text-amber-950" : "text-steel"}`}>
                      {hasPickupOnlyItem ? "Pickup Only — No Online Courier Delivery" : "Delivery Australia-wide"}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-steel">
                      {hasPickupOnlyItem ? (
                        <>
                          Your cart contains pickup-only item(s) for collection from Campbellfield VIC. Standard courier options are disabled for the order — remove those item(s) to quote delivery, or{" "}
                          <Link to="/contact" className="font-bold text-navy underline hover:text-ink">
                            ask our team for a custom freight quote
                          </Link>
                          .
                        </>
                      ) : addrStatus === "mismatch" ? (
                        "Fix the suburb or postcode above to see live courier prices."
                      ) : addrStatus === "checking" ? (
                        "Checking your address…"
                      ) : (
                        "Enter your suburb and postcode above to see live courier prices."
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {freightError && canQuoteLive && !freightFetching && (
              <button
                type="button"
                onClick={() => refetchFreight()}
                className="mt-3 cursor-pointer rounded-md border border-navy px-3 py-1.5 text-xs font-bold text-navy hover:bg-navy hover:text-white"
              >
                Try courier prices again
              </button>
            )}

            {ship !== PICKUP && (
              <label className="mt-4 flex cursor-pointer items-start gap-2 text-xs font-semibold text-steel">
                <input
                  type="checkbox"
                  checked={Boolean(form.hasForkliftOnSite)}
                  onChange={(e) => update("hasForkliftOnSite", e.target.checked)}
                  className="mt-0.5 h-4 w-4 cursor-pointer rounded accent-navy"
                />
                <span>Delivery site has a forklift or loading dock (helps avoid a tail-lift freight surcharge)</span>
              </label>
            )}

            <Field label={ship === PICKUP ? "Pickup notes" : "Delivery notes"} optional className="mt-5">
              <input
                value={form.notes}
                onChange={set("notes")}
                maxLength={300}
                placeholder={ship === PICKUP ? "Vehicle rego or who is collecting" : "Gate code, forklift on site or VIN"}
                aria-label="Delivery notes (optional)"
                className={input(false)}
              />
            </Field>
          </StepCard>

          {/* 3. PAYMENT */}
          <StepCard
            n={3}
            title="Payment"
            aside={
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <ShieldCheck size={14} /> 256-bit encrypted
              </span>
            }
          >
            <div className="grid gap-3">
              {PAYMENTS.map((p) => {
                const isSelected = payId === p.id;
                const Icon = p.icon;
                return (
                  <label
                    key={p.id}
                    className={`relative flex items-start gap-3.5 rounded-lg border p-4 transition ${
                      p.disabled
                        ? "cursor-not-allowed border-line bg-mist/20 opacity-50"
                        : isSelected
                        ? "cursor-pointer border-navy bg-navy/[0.03] ring-2 ring-navy/15"
                        : "cursor-pointer border-line hover:border-line-dark hover:bg-mist/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={p.id}
                      checked={isSelected}
                      disabled={p.disabled}
                      onChange={() => {
                        if (!p.disabled) setPay(p.id);
                      }}
                      className="mt-1 h-4 w-4 cursor-pointer accent-navy"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="flex items-center gap-2 text-sm font-extrabold text-ink">
                          <Icon size={16} className="text-navy" /> {p.name}
                        </span>
                        {p.badge && (
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                              p.badge.includes("INSTANT")
                                ? "border border-amber-300 bg-amber-100 text-amber-900"
                                : p.badge.includes("TRADE")
                                ? "border border-emerald-300 bg-emerald-100 text-emerald-900"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {p.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-steel">{p.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </StepCard>
        </div>

        {/* ORDER SUMMARY */}
        <aside className="rounded-xl border border-line bg-white p-5 shadow-[0_8px_30px_rgba(0,32,73,0.06)] lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink">Order summary</h2>
            <span className="rounded bg-mist px-2 py-0.5 text-[11px] font-bold text-navy">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="mt-4 max-h-[320px] space-y-4 overflow-auto pr-1">
            {lines.map((l) => (
              <div key={l.sku} className="flex gap-3">
                <span className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-line bg-mist">
                  <SafeImage src={l.image || imgFor(l.sku)} alt={l.name} className="h-full w-full object-cover" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] font-bold leading-snug text-ink">{l.name}</p>
                  <p className="font-mono text-[11px] text-faint">{l.sku}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="flex items-center rounded-md border border-line-dark">
                      <button
                        type="button"
                        onClick={() => setQty(l.itemId || l.sku, l.qty - 1)}
                        className="cursor-pointer px-2 py-1 transition-colors hover:bg-mist"
                        aria-label={`Decrease quantity of ${l.name}`}
                      >
                        <Minus size={12} />
                      </button>
                      <span className="tabular w-7 text-center text-xs font-bold">{l.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(l.itemId || l.sku, l.qty + 1)}
                        className="cursor-pointer px-2 py-1 transition-colors hover:bg-mist"
                        aria-label={`Increase quantity of ${l.name}`}
                      >
                        <Plus size={12} />
                      </button>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular text-[13px] font-extrabold">{formatAUD(l.price * l.qty)}</span>
                      <button
                        type="button"
                        onClick={() => remove(l.itemId || l.sku)}
                        className="cursor-pointer text-faint transition-colors hover:text-red-600"
                        aria-label={`Remove ${l.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            <p className="flex justify-between text-steel">
              <span>Subtotal</span>
              <span className="tabular font-bold text-ink">{formatAUD(totals.subtotal)}</span>
            </p>
            {totals.tradeDiscountAmount > 0 && (
              <p className="flex justify-between text-green-700">
                <span>Trade discount ({tradeDiscountPercent}%)</span>
                <span className="tabular font-bold">−{formatAUD(totals.tradeDiscountAmount)}</span>
              </p>
            )}
            {totals.couponDiscountAmount > 0 && (
              <p className="flex justify-between font-semibold text-emerald-700">
                <span className="flex items-center gap-1">
                  <Tag size={12} /> Promo ({appliedCoupon?.code || "10%"})
                </span>
                <span className="tabular font-bold">−{formatAUD(totals.couponDiscountAmount)}</span>
              </p>
            )}
            <p className="flex justify-between gap-3 text-steel">
              <span className="min-w-0">
                {shipOpt.id === PICKUP ? "Click & Collect" : shipOpt.name}
                {shipOpt.id !== PICKUP && shipOpt.price != null && shipOpt.sub && (
                  <span className="block text-[11px] text-faint">{shipOpt.sub}</span>
                )}
              </span>
              <span className={`tabular shrink-0 font-bold ${shipOpt.id === PICKUP ? "text-emerald-700" : "text-ink"}`}>
                {freightCell}
              </span>
            </p>
            {shipOpt.estimate && (
              <p className="flex justify-between text-xs text-faint">
                <span>{shipOpt.id === PICKUP ? "Collection hours" : "Estimated delivery"}</span>
                <span className="font-semibold text-steel">{shipOpt.estimate}</span>
              </p>
            )}
            {shipOpt.id !== PICKUP && shipWeightKg > 0 && (
              <p className="flex justify-between text-xs text-faint">
                <span>Shipping weight</span>
                <span className="font-semibold text-steel">{shipWeightKg.toLocaleString("en-AU", { maximumFractionDigits: 1 })} kg</span>
              </p>
            )}
            {totals.totalCoreDeposit > 0 && (
              <p className="flex justify-between text-steel">
                <span>Core deposit (refundable)</span>
                <span className="tabular font-bold text-ink">{formatAUD(totals.totalCoreDeposit)}</span>
              </p>
            )}
            <p className="tabular flex items-baseline justify-between border-t border-line pt-3 text-xl font-extrabold">
              <span>
                Total <span className="text-[11px] font-semibold text-faint">inc. GST</span>
              </span>
              <span>{grandLabel}</span>
            </p>
          </div>

          {/* Coupon */}
          <div className="mt-4 border-t border-line pt-4">
            {appliedCoupon ? (
              <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono tracking-wide text-emerald-900">{appliedCoupon.code}</span>
                  <span className="font-medium text-emerald-700">
                    {appliedCoupon.discountType === "FIXED"
                      ? `$${appliedCoupon.discountValue} off`
                      : `${appliedCoupon.discountValue}% off`}{" "}
                    applied
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="cursor-pointer text-xs font-bold text-red-600 hover:text-red-800 hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-800">
                  <Tag size={12} className="text-amber-500" /> Promo code
                </span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter promo code"
                    aria-label="Promo code"
                    className="h-9 w-full rounded-md border border-line-dark bg-white px-2.5 font-mono text-xs font-bold uppercase tracking-wider outline-none focus:border-navy"
                  />
                  <button
                    type="button"
                    disabled={couponLoading || !couponInput.trim()}
                    onClick={() => applyCouponCode(couponInput)}
                    className="shrink-0 cursor-pointer rounded-md bg-navy px-3.5 text-xs font-bold text-white transition hover:bg-gold hover:text-ink disabled:opacity-50"
                  >
                    {couponLoading ? "..." : "Apply"}
                  </button>
                </div>
                {couponErr && <p className="mt-1 text-[11px] font-semibold text-red-600">{couponErr}</p>}
              </div>
            )}
          </div>

          {/* Place order */}
          <button
            type="submit"
            disabled={placing || (freightFetching && canQuoteLive && ship !== PICKUP)}
            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-gold py-3.5 text-sm font-extrabold text-ink shadow-md transition-colors hover:bg-navy hover:text-white disabled:cursor-wait disabled:opacity-60"
          >
            {placing ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>
                  {payId === "Card" ? "Redirecting to Stripe…" : payId === "Pay on pickup" ? "Confirming pickup…" : "Placing order…"}
                </span>
              </>
            ) : (
              <>
                {payId === "Card" ? <CreditCard size={16} /> : <CheckCircle2 size={16} />}
                <span>
                  {payId === "Card"
                    ? `Pay with Card • ${grandLabel}`
                    : payId === "Pay on pickup"
                    ? `Place Click & Collect Order • ${grandLabel}`
                    : payId === "30 day fleet terms"
                    ? `Place on Trade Account • ${grandLabel}`
                    : `Place Order (Bank Transfer) • ${grandLabel}`}
                </span>
              </>
            )}
          </button>

          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-steel">
            <ShieldCheck size={14} className="text-emerald-600" />
            {payId === "Card" ? (
              <span>
                Secure card payment powered by <strong>Stripe</strong>
              </span>
            ) : payId === "Pay on pickup" ? (
              <span>Pay at the counter when you collect in Campbellfield</span>
            ) : payId === "30 day fleet terms" ? (
              <span>Commercial 30-day terms invoice issued upon dispatch</span>
            ) : (
              <span>Bank details are on your order confirmation</span>
            )}
          </p>

          {!user && (
            <p className="mt-3 border-t border-line/60 pt-3 text-center text-xs text-steel">
              Want to save your details?{" "}
              <button
                type="button"
                onClick={() => openAuthModal?.("login")}
                className="cursor-pointer border-none bg-transparent p-0 font-bold text-navy underline hover:text-ink"
              >
                Log in or create an account
              </button>
            </p>
          )}
        </aside>
      </form>
    </main>
  );
}
