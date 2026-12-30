import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Layers,
  Loader2,
  RefreshCw,
  Star,
} from "lucide-react";
import {
  getWebShowcase,
  updateWebShowcase,
  type HomeFeaturedConfig,
  type WebPillarItem,
  type WebScheduleConfig,
} from "../../admin/services/configService";
import { getProducts } from "../../products/services/productService";
import { extractApiErrorMessage } from "../../../utils/apiError";
import FeaturedShowcaseTab, { type WebProductLite } from "../components/FeaturedShowcaseTab";
import ServiceScheduleTab from "../components/ServiceScheduleTab";
import RestoBarPillarsTab from "../components/RestoBarPillarsTab";

type WebTab = "featured" | "schedule" | "pillars";

const EMPTY_FEATURED: HomeFeaturedConfig = {
  headline: "Selección de la Casa",
  subtitle: "Cócteles insignia y creaciones culinarias curadas por nuestro equipo.",
  badge: "Recomendados de la Casa",
  maxItems: 6,
  productIds: [],
};

const EMPTY_SCHEDULE: WebScheduleConfig = {
  openHour: 18,
  closeHour: 4,
  scheduleSummary: "",
  openLabel: "Barra y Fuegos en Servicio",
  closedLabel: "Reservas Online Disponibles",
  addressNote: "",
  whatsappPhone: "",
  whatsappLabel: "WhatsApp Barra VIP",
  clientWebUrl: "",
};

export default function WebManagementPage() {
  const [activeTab, setActiveTab] = useState<WebTab>("featured");
  const [homeFeatured, setHomeFeatured] = useState<HomeFeaturedConfig>(EMPTY_FEATURED);
  const [webSchedule, setWebSchedule] = useState<WebScheduleConfig>(EMPTY_SCHEDULE);
  const [webPillars, setWebPillars] = useState<WebPillarItem[]>([]);
  const [address, setAddress] = useState("");
  const [currencySymbol, setCurrencySymbol] = useState("$");
  const [products, setProducts] = useState<WebProductLite[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const notify = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [showcase, prods] = await Promise.all([getWebShowcase(), getProducts()]);
      if (showcase?.homeFeatured) {
        setHomeFeatured({
          headline: showcase.homeFeatured.headline || EMPTY_FEATURED.headline,
          subtitle: showcase.homeFeatured.subtitle || EMPTY_FEATURED.subtitle,
          badge: showcase.homeFeatured.badge || EMPTY_FEATURED.badge,
          maxItems: showcase.homeFeatured.maxItems || 6,
          productIds: Array.isArray(showcase.homeFeatured.productIds)
            ? showcase.homeFeatured.productIds
            : [],
        });
      }
      if (showcase?.webSchedule) {
        setWebSchedule({ ...EMPTY_SCHEDULE, ...showcase.webSchedule });
      }
      if (Array.isArray(showcase?.webPillars)) {
        setWebPillars(showcase.webPillars);
      }
      setAddress(showcase?.business?.address || "");
      setCurrencySymbol(showcase?.business?.currencySymbol || "$");
      setProducts(Array.isArray(prods) ? (prods as unknown as WebProductLite[]) : []);
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudo cargar la configuración del portal web."));
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (section: WebTab) => {
    setSaving(true);
    try {
      const payload =
        section === "featured"
          ? { homeFeatured }
          : section === "schedule"
            ? { webSchedule, business: { address } }
            : { webPillars };
      const updated = await updateWebShowcase(payload);
      if (updated?.homeFeatured) {
        setHomeFeatured({
          ...EMPTY_FEATURED,
          ...updated.homeFeatured,
          productIds: updated.homeFeatured.productIds || [],
        });
      }
      if (updated?.webSchedule) {
        setWebSchedule({ ...EMPTY_SCHEDULE, ...updated.webSchedule });
      }
      if (Array.isArray(updated?.webPillars)) {
        setWebPillars(updated.webPillars);
      }
      if (updated?.business?.address !== undefined) {
        setAddress(updated.business.address);
      }
      notify("success", "Cambios publicados en el portal web.");
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudieron guardar los cambios."));
    } finally {
      setSaving(false);
    }
  };

  const handleOpenClientWeb = () => {
    const target = webSchedule.clientWebUrl?.trim() || `${window.location.origin}/cliente`;
    window.open(target, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="w-full space-y-4 pb-6">
      <header className="dash-panel p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)] inline-flex items-center gap-2">
            <Globe size={18} className="text-[var(--dash-gold-text)]" />
            Gestión del portal web
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Control real de la portada cliente: destacados ordenables, horarios del beacon, WhatsApp y los 4 pilares.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            aria-label="Actualizar"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={handleOpenClientWeb}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-medium text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] hover:text-[var(--dash-gold-text)]"
          >
            <ExternalLink size={13} />
            Ver sitio web
          </button>
        </div>
      </header>

      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium ${
            toast.type === "success"
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {toast.text}
        </div>
      )}

      <div
        role="tablist"
        className="inline-flex flex-wrap items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-1 gap-1"
      >
        {(
          [
            { id: "featured", label: "Destacados de portada", icon: Star },
            { id: "schedule", label: "Horarios y contacto", icon: Clock },
            { id: "pillars", label: "Los 4 pilares", icon: Layers },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === id
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] border border-transparent hover:text-[var(--dash-text)]"
            }`}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="dash-panel py-16 flex items-center justify-center gap-2 text-xs text-[var(--dash-gold-text)]">
          <Loader2 size={18} className="animate-spin" />
          Cargando configuración del portal web...
        </div>
      ) : activeTab === "featured" ? (
        <FeaturedShowcaseTab
          config={homeFeatured}
          products={products}
          saving={saving}
          currencySymbol={currencySymbol}
          onChange={setHomeFeatured}
          onSave={() => handleSave("featured")}
        />
      ) : activeTab === "schedule" ? (
        <ServiceScheduleTab
          schedule={webSchedule}
          address={address}
          saving={saving}
          onChangeSchedule={setWebSchedule}
          onChangeAddress={setAddress}
          onSave={() => handleSave("schedule")}
        />
      ) : (
        <RestoBarPillarsTab
          pillars={webPillars}
          saving={saving}
          onChange={setWebPillars}
          onSave={() => handleSave("pillars")}
        />
      )}
    </div>
  );
}
