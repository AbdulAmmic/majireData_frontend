"use client";

import { API_BASE_URL } from "@/config";
import { useEffect, useState } from "react";
import type { ProviderKey } from "@/components/providerToggle";
import { RefreshCw, Loader2, AlertTriangle, ArrowRight, Check } from "lucide-react";

type Row = {
    plan_id: string; network: string; name: string; plan_type?: string; validity?: string;
    cost?: number; sell?: number; new_cost?: number; new_sell?: number; markup?: string; loss_now?: boolean;
};
type Preview = {
    provider_label?: string; provider_plans: number; active_now: number; skipped_networks: Record<string, number>;
    changed: Row[]; new: Row[]; gone: Row[]; back: Row[]; legacy: Row[]; selling_below_cost: number; looks_safe: boolean;
};

const naira = (n?: number) => `₦${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

async function call(path: string, method = "GET", body?: unknown) {
    try {
        const res = await fetch(`${API_BASE_URL}/api/admin/${path}`, {
            method,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
            body: body ? JSON.stringify(body) : undefined,
        });
        const json = await res.json().catch(() => ({}));
        return { ok: res.ok && json.success !== false, message: json.message || "Something went wrong", data: json.data || {} };
    } catch {
        return { ok: false, message: "Network problem. Try again.", data: {} as any };
    }
}

function Section({ title, tone, rows, render, empty }: {
    title: string; tone: string; rows: Row[]; render: (r: Row) => React.ReactNode; empty?: string;
}) {
    const [open, setOpen] = useState(rows.length > 0 && rows.length <= 12);
    if (!rows.length && !empty) return null;
    return (
        <div className="border border-gray-100 rounded-lg">
            <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 text-left">
                <span className={`text-sm font-semibold ${tone}`}>{title} <span className="text-gray-400 font-normal">({rows.length})</span></span>
                <span className="text-xs text-gray-400">{rows.length ? (open ? "Hide" : "Show") : ""}</span>
            </button>
            {open && rows.length > 0 && (
                <ul className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
                    {rows.map((r) => (
                        <li key={`${title}-${r.plan_id}`} className="px-4 py-2 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                            <span className="text-gray-800">
                                <span className="text-[11px] font-mono text-gray-400 mr-2">#{r.plan_id}</span>
                                {r.name}{r.validity ? <span className="text-gray-400"> · {r.validity}</span> : null}
                            </span>
                            <span className="text-xs text-gray-600 sm:text-right">{render(r)}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// Admin: compare data plans with the provider and apply the changes.
const PROVIDERS: { key: ProviderKey; label: string }[] = [
    { key: "LEGITDATAWAY", label: "Legitdataway" },
    { key: "ULAKTECH", label: "Ulaktech" },
];

export default function PlanSync({ onApplied, defaultProvider }: { onApplied?: () => void; defaultProvider?: ProviderKey }) {
    const [provider, setProvider] = useState<ProviderKey>(defaultProvider || "LEGITDATAWAY");
    const [markup, setMarkup] = useState("5");
    const [loading, setLoading] = useState(false);
    const [applying, setApplying] = useState(false);
    const [pv, setPv] = useState<Preview | null>(null);
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const providerLabel = PROVIDERS.find((p) => p.key === provider)?.label || provider;

    useEffect(() => { if (defaultProvider) setProvider(defaultProvider); }, [defaultProvider]);

    const pick = (key: ProviderKey) => { setProvider(key); setPv(null); setMsg(null); };

    const check = async () => {
        setLoading(true); setMsg(null); setPv(null);
        const r = await call(`plans/sync/preview?markup=${encodeURIComponent(markup || "5")}&provider=${provider}`);
        setLoading(false);
        if (!r.ok) { setMsg({ ok: false, text: r.message }); return; }
        setPv(r.data);
    };

    const apply = async () => {
        if (!pv) return;
        const parts = [
            pv.changed.length && `${pv.changed.length} cost changes`,
            pv.new.length && `${pv.new.length} new plans at ${markup}% markup`,
            pv.gone.length && `${pv.gone.length} plans switched off`,
            pv.back.length && `${pv.back.length} switched back on`,
            pv.legacy?.length && `${pv.legacy.length} old-provider plans switched off`,
        ].filter(Boolean).join(", ");
        if (!confirm(`Apply to ${providerLabel}: ${parts}?\n\nIf ${providerLabel} is the provider in use, customers see the new prices straight away.`)) return;
        setApplying(true);
        const r = await call("plans/sync/apply", "POST", { markup: Number(markup || 5), provider });
        setApplying(false);
        if (!r.ok) { setMsg({ ok: false, text: r.message }); return; }
        const s = r.data;
        setMsg({ ok: true, text: `Done: ${s.updated_cost} costs updated, ${s.added} added, ${s.switched_off + (s.old_provider_switched_off || 0)} switched off, ${s.switched_back_on} back on${s.cable_added ? `, ${s.cable_added} cable plans added` : ""}.` });
        setPv(null);
        onApplied?.();
    };

    const nothing = pv && !pv.changed.length && !pv.new.length && !pv.gone.length && !pv.back.length && !(pv.legacy?.length);

    return (
        <section className="bg-white rounded-xl border border-gray-200 px-4 py-3 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center flex-shrink-0">
                        <RefreshCw className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900">Refresh plans from provider</p>
                        <p className="text-xs text-gray-500">Shows new plans, price changes and stopped plans. Nothing changes until you Apply.</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span role="radiogroup" aria-label="Provider to refresh" className="flex rounded-lg bg-gray-100 p-1 gap-1">
                        {PROVIDERS.map((p) => (
                            <button key={p.key} type="button" role="radio" aria-checked={provider === p.key} onClick={() => pick(p.key)} disabled={loading || applying}
                                className={`px-3 py-1.5 rounded-md text-sm ${provider === p.key ? "bg-white shadow-sm text-gray-900 font-semibold" : "text-gray-500 hover:text-gray-800"}`}>
                                {p.label}
                            </button>
                        ))}
                    </span>
                    <label className="relative" title="Markup for new plans">
                        <span className="sr-only">Markup for new plans</span>
                        <input type="number" inputMode="decimal" value={markup} onChange={(e) => setMarkup(e.target.value)}
                            className="w-28 pl-3 pr-14 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">% new</span>
                    </label>
                    <button onClick={check} disabled={loading || applying}
                        className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white px-3.5 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Check
                    </button>
                </div>
            </div>

            {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}

            {pv && (
                <div className="space-y-3">
                    <p className="text-sm text-gray-600">
                        {pv.provider_label || providerLabel} lists <b>{pv.provider_plans}</b> plans; you have <b>{pv.active_now}</b> live.
                        {Object.keys(pv.skipped_networks).length > 0 && (
                            <> Not imported (network not offered in the app): {Object.entries(pv.skipped_networks).map(([n, c]) => `${n} (${c})`).join(", ")}.</>
                        )}
                    </p>
                    {pv.selling_below_cost > 0 && (
                        <p className="flex items-start gap-2 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">
                            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            {pv.selling_below_cost} plan(s) currently sell below what the provider charges you. Applying fixes this.
                        </p>
                    )}
                    {!pv.looks_safe && (
                        <p className="text-sm text-orange-700 bg-orange-50 rounded-lg px-3 py-2">The provider returned far fewer plans than usual. Apply is blocked; try again later.</p>
                    )}
                    {nothing ? (
                        <p className="text-sm text-green-700 flex items-center gap-1"><Check className="w-4 h-4" /> Everything matches the provider.</p>
                    ) : (
                        <>
                            <Section title="Cost changed" tone="text-blue-700" rows={pv.changed} render={(r) => (
                                <span className={r.loss_now ? "text-red-600 font-semibold" : ""}>
                                    cost {naira(r.cost)} <ArrowRight className="inline w-3 h-3" /> {naira(r.new_cost)} · sells {naira(r.sell)} <ArrowRight className="inline w-3 h-3" /> {naira(r.new_sell)} ({r.markup})
                                </span>
                            )} />
                            <Section title="New at provider (will be added)" tone="text-green-700" rows={pv.new}
                                render={(r) => <span>cost {naira(r.cost)} · sells {naira(r.sell)}</span>} />
                            <Section title="Stopped by provider (will be switched off)" tone="text-red-700" rows={pv.gone}
                                render={(r) => <span>sells {naira(r.sell)}</span>} />
                            <Section title="Back at provider (will be switched on)" tone="text-gray-800" rows={pv.back}
                                render={(r) => <span>cost {naira(r.new_cost)}</span>} />
                            <Section title="Old provider's plans (will be switched off)" tone="text-gray-500" rows={pv.legacy || []}
                                render={(r) => <span>sells {naira(r.sell)}</span>} />
                            <button onClick={apply} disabled={applying || !pv.looks_safe}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50">
                                {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Apply changes
                            </button>
                        </>
                    )}
                </div>
            )}
        </section>
    );
}
