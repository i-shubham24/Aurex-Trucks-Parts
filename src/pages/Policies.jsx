import { Link, useSearchParams, useLocation, useNavigate } from "react-router-dom";
import { useCompany, useSite } from "../store/site";
import EmailLink from "../components/EmailLink";
import { buildPolicies, POLICIES_UPDATED as UPDATED } from "../data/policies";

export default function Policies({ initial = "shipping" }) {
  const company = useCompany();
  const { settings } = useSite();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const tabs = buildPolicies({ company, settings });

  const currentPath = location.pathname.replace(/^\//, "");
  const isDirect = tabs.some((t) => t.id === currentPath);
  const wanted = isDirect ? currentPath : (params.get("tab") || initial);
  const active = tabs.find((t) => t.id === wanted) || tabs[0];

  const handleTabChange = (tabId) => {
    if (isDirect) {
      navigate(`/${tabId}`);
    } else {
      setParams({ tab: tabId }, { replace: true });
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <p className="text-[12px] text-faint"><Link to="/" className="hover:text-navy hover:underline">Home</Link> / <span className="font-semibold text-ink">Policies</span></p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">The fine print, plainly written.</h1>
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Policies">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active.id === t.id}
            onClick={() => handleTabChange(t.id)}
            className={`rounded-md px-3.5 py-2.5 text-xs font-bold uppercase tracking-wide transition-colors ${active.id === t.id ? "bg-ink text-white" : "bg-mist text-steel hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-md border border-line bg-white">
        <div className="border-b border-line bg-mist px-5 py-4">
          <h2 className="text-base font-extrabold">{active.title}</h2>
          <p className="mt-1 text-sm leading-6 text-steel">{active.intro}</p>
        </div>
        <div className="divide-y divide-line">
          {active.body.map(([heading, paragraphs]) => (
            <div key={heading} className="grid grid-cols-1 gap-1.5 px-5 py-4 sm:grid-cols-[200px_minmax(0,1fr)]">
              <h3 className="text-sm font-bold">{heading}</h3>
              <div className="space-y-2">
                {paragraphs.map((text) => (
                  <p key={text} className="text-sm leading-6 text-steel">{text}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm text-steel">
        Something not covered? Call <a className="font-bold text-navy underline" href={company.phoneHref}>{company.phone}</a> or email{" "}
        <EmailLink email={company.email} className="font-bold text-navy underline" />. Last updated {UPDATED}.
      </p>
    </main>
  );
}
