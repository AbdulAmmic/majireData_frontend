"use client";

import { API_BASE_URL } from "@/config";
import { useEffect, useState } from "react";
import { Loader2, Check, Server } from "lucide-react";

export type ProviderKey = "LEGITDATAWAY" | "ULAKTECH";
type Provider = { key: ProviderKey; label: string; configured: boolean; active: boolean; plans: { data: number; cable: number } };

async function call(method = "GET", body?: unknown) {
    try {
        const res = await fetch(`${API_BASE_URL}/api/admin/vtu-provider`, {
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

// Admin: choose which VTU provider customers buy data, airtime, cable, electricity and exam pins from.
export default function ProviderToggle({ onChange }: { onChange?: (active: ProviderKey) => void }) {
    const [providers, setProviders] = useState<Provider[]>([]);
    const [loading, setLoading] = useState(true);
    const [switching, setSwitching] = useState<ProviderKey | null>(null);
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

    const show = (data: any) => {
        setProviders(data.providers || []);
        if (data.active) onChange?.(data.active);
    };

    useEffect(() => {
        call().then((r) => {
            setLoading(false);
            if (r.ok) show(r.data);
            else setMsg({ ok: false, text: r.message });
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const choose = async (p: Provider) => {
        if (p.active || switching) return;
        if (!p.configured) { setMsg({ ok: false, text: `${p.label}: API token not added on the server yet.` }); return; }
        if (!p.plans.data) { setMsg({ ok: false, text: `${p.label} has no plans yet. Refresh its plans below first.` }); return; }
        if (!confirm(`Switch to ${p.label}?\n\nFrom now on customers see ${p.label}'s data and cable plans and every purchase goes to ${p.label}. Make sure your ${p.label} wallet is funded.`)) return;
        setSwitching(p.key); setMsg(null);
        const r = await call("POST", { provider: p.key });
        setSwitching(null);
        if (!r.ok) { setMsg({ ok: false, text: r.message }); return; }
        show(r.data);
        const exams = (r.data.exam_costs || []).length ? ` Exam pin costs updated: ${r.data.exam_costs.join("; ")}.` : "";
        setMsg({ ok: true, text: `${r.message}.${exams}` });
    };

    const current = providers.find((p) => p.active);

    return (
        <section className="bg-white rounded-xl border border-gray-200 px-4 py-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                        <Server className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900">VTU provider</p>
                        <p className="text-xs text-gray-500 truncate">
                            {loading ? "Loading…" : current ? `Customers buy from ${current.label}` : "Where purchases go"}
                        </p>
                    </div>
                </div>

                {!loading && providers.length > 0 && (
                    <div role="radiogroup" aria-label="VTU provider" className="grid grid-cols-2 sm:flex rounded-lg bg-gray-100 p-1 gap-1">
                        {providers.map((p) => (
                            <button key={p.key} role="radio" aria-checked={p.active} onClick={() => choose(p)} disabled={!!switching}
                                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition ${p.active
                                    ? "bg-white shadow-sm text-gray-900 font-semibold"
                                    : "text-gray-500 hover:text-gray-800"}`}>
                                {switching === p.key ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    : p.active ? <Check className="w-3.5 h-3.5 text-blue-600" />
                                    : <span className={`w-1.5 h-1.5 rounded-full ${p.configured && p.plans.data ? "bg-green-500" : "bg-orange-400"}`} />}
                                {p.label}
                                <span className="text-[11px] font-normal text-gray-400">{p.plans.data}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {msg && <p className={`text-xs mt-2 ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
        </section>
    );
}
