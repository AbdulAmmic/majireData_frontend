"use client";

import { API_BASE_URL } from "@/config";
import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { loadSupportContact, whatsappLink, WhatsAppIcon, SupportContact } from "@/components/whatsAppButton";

// Admin: the WhatsApp number customers see on every page. Empty = the button is hidden.
export default function SupportContactSettings() {
    const [current, setCurrent] = useState<SupportContact | null>(null);
    const [value, setValue] = useState("");
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

    useEffect(() => {
        loadSupportContact().then((c) => { setCurrent(c); setValue(c?.display || ""); });
    }, []);

    const save = async () => {
        setSaving(true);
        setMsg(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/support/contact`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
                body: JSON.stringify({ whatsapp: value.trim() }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || json.success === false) {
                setMsg({ ok: false, text: json.message || "Could not save" });
            } else {
                setCurrent(json.data);
                setValue(json.data.display || "");
                loadSupportContact(true);
                setMsg({ ok: true, text: json.data.whatsapp ? "Saved. Customers now see this number." : "Removed. The WhatsApp button is hidden." });
            }
        } catch {
            setMsg({ ok: false, text: "Network problem. Try again." });
        } finally {
            setSaving(false);
        }
    };

    const dirty = value.trim() !== (current?.display || "");

    return (
        <section className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start gap-3 mb-4">
                <span className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center flex-shrink-0">
                    <WhatsAppIcon className="w-6 h-6" />
                </span>
                <div>
                    <h2 className="font-semibold text-gray-900">WhatsApp support number</h2>
                    <p className="text-sm text-gray-500">Shown to customers on every page. Tapping it opens a WhatsApp chat with you. Leave empty to hide it.</p>
                </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
                <input type="tel" inputMode="tel" value={value} onChange={(e) => { setValue(e.target.value); setMsg(null); }}
                    placeholder="08031234567"
                    className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                <button onClick={save} disabled={saving || !dirty}
                    className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-40">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
                </button>
            </div>
            <div className="mt-2 text-xs">
                {msg ? <p className={msg.ok ? "text-green-700" : "text-red-600"}>{msg.text}</p>
                    : current?.whatsapp ? (
                        <p className="text-gray-500">Live: <a href={whatsappLink(current)} target="_blank" rel="noopener noreferrer" className="text-green-700 font-medium hover:underline">{current.display}</a> (tap to test)</p>
                    ) : <p className="text-gray-400">Not set: customers don&apos;t see a WhatsApp button yet.</p>}
            </div>
        </section>
    );
}
