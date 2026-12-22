"use client";

import { API_BASE_URL } from "@/config";
import { useEffect, useState } from "react";
import { Loader2, Check, AlertTriangle, Server } from "lucide-react";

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
        if (!confirm(`Switch to ${p.label}?\n\nFrom now on customers see ${p.label}'s data and cable plans and every purchase goes to ${p.label}. Make sure your ${p.label} wallet is funded.`)) return;
        setSwitching(p.key); setMsg(null);
        const r = await call("POST", { provider: p.key });
        setSwitching(null);
        if (!r.ok) { setMsg({ ok: false, text: r.message }); return; }
        show(r.data);
        const exams = (r.data.exam_costs || []).length ? ` Exam pin costs updated: ${r.data.exam_costs.join("; ")}.` : "";
        setMsg({ ok: true, text: `${r.message}.${exams}` });
    };

    return (
        <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <div>
                <h2 className="font-semibold text-gray-900 flex items-center gap-2"><Server className="w-4 h-4 text-gray-500" /> VTU provider</h2>
                <p className="text-sm text-gray-500">Where customers&apos; data, airtime, cable, electricity and exam pin purchases go. Switching takes effect straight away.</p>
            </div>

            {loading ? (
                <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {providers.map((p) => {
                        const blocked = !p.configured || p.plans.data === 0;
                        return (
                            <button key={p.key} onClick={() => choose(p)} disabled={p.active || !!switching}
                                className={`text-left rounded-xl border-2 p-4 transition ${p.active
                                    ? "border-blue-600 bg-blue-50"
                                    : "border-gray-200 hover:border-blue-300 disabled:opacity-60"}`}>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-gray-900">{p.label}</span>
                                    {p.active ? (
                                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-blue-600 rounded-full px-2 py-0.5"><Check className="w-3 h-3" /> In use</span>
                                    ) : switching === p.key ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                                    ) : (
                                        <span className="text-xs font-medium text-blue-600">Switch to this</span>
                                    )}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{p.plans.data} data plans · {p.plans.cable} cable plans live</p>
                                {blocked && !p.active && (
                                    <p className="flex items-start gap-1 text-xs text-orange-700 mt-2">
                                        <AlertTriangle className="w-3.5 h-3.5 mt-px flex-shrink-0" />
                                        {!p.configured ? "API token not added on the server yet." : "No plans yet: refresh its plans below first."}
                                    </p>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}

            {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
        </section>
    );
}
