"use client";

import { API_BASE_URL } from "@/config";
import { useEffect, useMemo, useState } from "react";
import { Plus, Edit, Trash2, X, Search } from "lucide-react";
import PlanSync from "@/components/planSync";
import ProviderToggle, { type ProviderKey } from "@/components/providerToggle";

const PROVIDER_TAGS: Record<string, { label: string; cls: string }> = {
    "lgt-": { label: "Legitdataway", cls: "bg-violet-50 text-violet-700" },
    "ulk-": { label: "Ulaktech", cls: "bg-amber-50 text-amber-700" },
};
const providerTag = (id: string) => PROVIDER_TAGS[String(id).slice(0, 4)];
const providerKeyOf = (id: string) => (String(id).startsWith("lgt-") ? "LEGITDATAWAY" : String(id).startsWith("ulk-") ? "ULAKTECH" : "SHARED");
const PAGE = 50;
const naira = (n: any) => `₦${Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export default function AdminPricingPage() {
    const [prices, setPrices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeProvider, setActiveProvider] = useState<ProviderKey | undefined>();
    const [providerKey, setProviderKey] = useState(0);   // reloads the provider card's plan counts after a refresh
    const [q, setQ] = useState("");
    const [provFilter, setProvFilter] = useState<"ALL" | ProviderKey | "SHARED">("ALL");
    const [svcFilter, setSvcFilter] = useState("ALL");
    const [onlyActive, setOnlyActive] = useState(true);
    const [shown, setShown] = useState(PAGE);
    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState<any>(null);

    const [formData, setFormData] = useState({
        service: "DATA",
        provider_code: "",
        provider_cost_naira: "",
        markup_type: "FLAT",
        markup_value: "",
        active: true,
        name: "",
        network: "",
        plan_type: "",
        validity: "",
        provider: "" as string,
    });

    const filtered = useMemo(() => {
        const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
        return prices.filter((p) =>
            (!onlyActive || p.active) &&
            (svcFilter === "ALL" || p.service === svcFilter) &&
            (provFilter === "ALL" || providerKeyOf(p.id) === provFilter) &&
            words.every((w) => `${p.name || ""} ${p.network || ""} ${p.plan_type || ""} ${p.provider_code} ${p.validity || ""}`.toLowerCase().includes(w)));
    }, [prices, q, provFilter, svcFilter, onlyActive]);

    useEffect(() => setShown(PAGE), [q, provFilter, svcFilter, onlyActive]);
    const services = useMemo(() => Array.from(new Set(prices.map((p) => p.service))).sort(), [prices]);
    const visible = filtered.slice(0, shown);

    const needsNetwork = ["DATA", "AIRTIME", "CABLE"].includes(formData.service);
    const needsPlanDetails = formData.service === "DATA";

    useEffect(() => {
        fetchPrices();
    }, []);

    const fetchPrices = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE_URL}/api/admin/prices`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setPrices(data.data.items);
            }
        } catch (error) {
            console.error("Failed to fetch prices", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem("token");
            const url = editingItem
                ? `${API_BASE_URL}/api/admin/prices/${editingItem.id}`
                : `${API_BASE_URL}/api/admin/prices`;

            const method = editingItem ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            const data = await res.json();
            if (data.success) {
                alert(editingItem ? "Plan updated" : "Plan created");
                setShowModal(false);
                fetchPrices();
            } else {
                alert(data.message || "Operation failed");
            }
        } catch (error) {
            console.error("Error saving price", error);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this plan?")) return;

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE_URL}/api/admin/prices/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.ok) {
                alert("Plan deleted");
                fetchPrices();
            } else {
                alert("Failed to delete plan");
            }
        } catch (error) {
            console.error("Error deleting price", error);
        }
    };

    const openEdit = (item: any) => {
        setEditingItem(item);
        setFormData({
            service: item.service,
            provider_code: item.provider_code,
            provider_cost_naira: item.provider_cost_naira.toString(),
            markup_type: item.markup_type,
            markup_value: item.markup_value.toString(),
            active: item.active,
            name: item.name || "",
            network: item.network || "",
            plan_type: item.plan_type || "",
            validity: item.validity || "",
            provider: providerKeyOf(item.id),
        });
        setShowModal(true);
    };

    const openCreate = () => {
        setEditingItem(null);
        setFormData({
            service: "DATA",
            provider_code: "",
            provider_cost_naira: "",
            markup_type: "FLAT",
            markup_value: "0",
            active: true,
            name: "",
            network: "",
            plan_type: "",
            validity: "",
            provider: activeProvider || "LEGITDATAWAY",
        });
        setShowModal(true);
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center gap-3">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Pricing & Plans</h1>
                    <p className="text-gray-500 text-sm">Manage service prices and markups</p>
                </div>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex-shrink-0"
                >
                    <Plus className="w-4 h-4" />
                    Add Plan
                </button>
            </div>

            <ProviderToggle key={providerKey} onChange={setActiveProvider} />

            <PlanSync onApplied={() => { fetchPrices(); setProviderKey((k) => k + 1); }} defaultProvider={activeProvider} />

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="p-3 sm:p-4 border-b border-gray-100 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                        <label className="relative flex-1">
                            <span className="sr-only">Search plans</span>
                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: mtn 1gb sme, dstv, 37…"
                                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </label>
                        <select value={svcFilter} onChange={(e) => setSvcFilter(e.target.value)} aria-label="Service"
                            className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white">
                            <option value="ALL">All services</option>
                            {services.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {([["ALL", "All"], ["LEGITDATAWAY", "Legitdataway"], ["ULAKTECH", "Ulaktech"], ["SHARED", "Shared"]] as const).map(([k, label]) => (
                            <button key={k} onClick={() => setProvFilter(k)}
                                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${provFilter === k
                                    ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}>
                                {label}{k === activeProvider ? " · in use" : ""}
                            </button>
                        ))}
                        <label className="ml-auto flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                            <input type="checkbox" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} className="rounded" />
                            Active only
                        </label>
                    </div>
                    <p className="text-xs text-gray-400">{loading ? "Loading…" : `${filtered.length} of ${prices.length} plans`}</p>
                </div>

                {/* Phones and narrow screens: cards */}
                <ul className="xl:hidden divide-y divide-gray-100">
                    {!loading && filtered.length === 0 && <li className="px-4 py-8 text-center text-sm text-gray-500">No plans match</li>}
                    {visible.map((item) => {
                        const tag = providerTag(item.id);
                        return (
                            <li key={item.id} className="px-4 py-3 flex items-start gap-3">
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">{item.name || item.service}</p>
                                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                                        <span className="text-gray-500">{item.service}</span>
                                        {tag && <span className={`px-1.5 py-0.5 rounded ${tag.cls}`}>{tag.label}</span>}
                                        {!item.active && <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600">Off</span>}
                                        <span className="text-gray-400 font-mono">#{item.provider_code}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        cost {naira(item.provider_cost_naira)} · {item.markup_type === "PERCENT" ? `${item.markup_value}%` : `₦${item.markup_value}`} · <b className="text-gray-900">sells {naira(item.selling_price_naira)}</b>
                                    </p>
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => openEdit(item)} aria-label="Edit" className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg"><Edit className="w-4 h-4" /></button>
                                    <button onClick={() => handleDelete(item.id)} aria-label="Delete" className="p-2 hover:bg-red-50 text-red-600 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </li>
                        );
                    })}
                </ul>

                {/* Larger screens: table */}
                <div className="hidden xl:block overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                        <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                            <tr>
                                <th className="px-4 py-3 font-medium">Plan</th>
                                <th className="px-4 py-3 font-medium">Provider</th>
                                <th className="px-4 py-3 font-medium">Code</th>
                                <th className="px-4 py-3 font-medium text-right">Cost</th>
                                <th className="px-4 py-3 font-medium text-right">Markup</th>
                                <th className="px-4 py-3 font-medium text-right whitespace-nowrap">Sells at</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 font-medium text-right"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">No plans match</td></tr>
                            ) : (
                                visible.map((item) => {
                                    const tag = providerTag(item.id);
                                    return (
                                        <tr key={item.id} className="hover:bg-gray-50/60">
                                            <td className="px-4 py-2.5">
                                                <p className="font-medium text-gray-900 min-w-[160px]">{item.name || "—"}</p>
                                                <p className="text-xs text-gray-400">{item.service}{item.network ? ` · ${String(item.network).toUpperCase()}` : ""}{item.validity ? ` · ${item.validity}` : ""}</p>
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {tag ? <span className={`px-2 py-0.5 rounded text-xs ${tag.cls}`}>{tag.label}</span> : <span className="text-xs text-gray-400">Shared</span>}
                                            </td>
                                            <td className="px-4 py-2.5 font-mono text-xs">{item.provider_code}</td>
                                            <td className="px-4 py-2.5 text-right tabular-nums">{naira(item.provider_cost_naira)}</td>
                                            <td className="px-4 py-2.5 text-right tabular-nums">
                                                {item.markup_type === "PERCENT" ? `${item.markup_value}%` : `₦${item.markup_value}`}
                                            </td>
                                            <td className="px-4 py-2.5 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">{naira(item.selling_price_naira)}</td>
                                            <td className="px-4 py-2.5">
                                                {item.active ? (
                                                    <span className="text-green-700 bg-green-50 px-2 py-0.5 rounded text-xs">Active</span>
                                                ) : (
                                                    <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded text-xs">Off</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <div className="flex justify-end gap-1">
                                                    <button onClick={() => openEdit(item)} aria-label="Edit" className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg"><Edit className="w-4 h-4" /></button>
                                                    <button onClick={() => handleDelete(item.id)} aria-label="Delete" className="p-2 hover:bg-red-50 text-red-600 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {filtered.length > shown && (
                    <div className="p-3 border-t border-gray-100 text-center">
                        <button onClick={() => setShown((n) => n + PAGE)} className="text-sm font-medium text-blue-600 hover:text-blue-700">
                            Show more ({filtered.length - shown} left)
                        </button>
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-900">
                                {editingItem ? "Edit Plan" : "New Plan"}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
                                    <select
                                        value={formData.service}
                                        onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="DATA">DATA</option>
                                        <option value="AIRTIME">AIRTIME</option>
                                        <option value="CABLE">CABLE</option>
                                        <option value="ELECTRICITY">ELECTRICITY</option>
                                        <option value="EPIN">EPIN</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Provider Code</label>
                                    <input
                                        type="text"
                                        value={formData.provider_code}
                                        onChange={(e) => setFormData({ ...formData, provider_code: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                        placeholder="Provider's plan ID, e.g. 37"
                                    />
                                </div>
                            </div>

                            {!editingItem && ["DATA", "CABLE"].includes(formData.service) && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
                                    <select
                                        value={formData.provider}
                                        onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="LEGITDATAWAY">Legitdataway</option>
                                        <option value="ULAKTECH">Ulaktech</option>
                                    </select>
                                    <p className="text-xs text-gray-500 mt-1">The plan ID above must be this provider&apos;s. Customers see it only while this provider is in use.</p>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    placeholder="e.g. MTN 1GB SME - 30 days"
                                />
                            </div>

                            {needsNetwork && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Network</label>
                                        <select
                                            value={formData.network}
                                            onChange={(e) => setFormData({ ...formData, network: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                        >
                                            <option value="">Select network</option>
                                            {formData.service === "CABLE" ? (
                                                <>
                                                    <option value="gotv">GOTV</option>
                                                    <option value="dstv">DSTV</option>
                                                    <option value="startimes">STARTIMES</option>
                                                </>
                                            ) : (
                                                <>
                                                    <option value="mtn">MTN</option>
                                                    <option value="airtel">AIRTEL</option>
                                                    <option value="glo">GLO</option>
                                                    <option value="9mobile">9MOBILE</option>
                                                </>
                                            )}
                                        </select>
                                    </div>
                                    {needsPlanDetails && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Plan Type</label>
                                            <input
                                                type="text"
                                                value={formData.plan_type}
                                                onChange={(e) => setFormData({ ...formData, plan_type: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                                placeholder="e.g. SME, GIFTING"
                                            />
                                        </div>
                                    )}
                                </div>
                            )}

                            {needsPlanDetails && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Validity</label>
                                    <input
                                        type="text"
                                        value={formData.validity}
                                        onChange={(e) => setFormData({ ...formData, validity: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                        placeholder="e.g. 30 days"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price (₦)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={formData.provider_cost_naira}
                                        onChange={(e) => setFormData({ ...formData, provider_cost_naira: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                        placeholder="0.00"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Active</label>
                                    <select
                                        value={formData.active ? "true" : "false"}
                                        onChange={(e) => setFormData({ ...formData, active: e.target.value === "true" })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="true">Yes</option>
                                        <option value="false">No</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Markup Type</label>
                                    <select
                                        value={formData.markup_type}
                                        onChange={(e) => setFormData({ ...formData, markup_type: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="FLAT">Flat (₦)</option>
                                        <option value="PERCENT">Percentage (%)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Markup Value</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={formData.markup_value}
                                        onChange={(e) => setFormData({ ...formData, markup_value: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                        placeholder="0"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                            >
                                {editingItem ? "Save Changes" : "Create Plan"}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
