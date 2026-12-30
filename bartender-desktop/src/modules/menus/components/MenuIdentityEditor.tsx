"use client";

import { useState } from "react";
import { Type, Image as ImageIcon, Globe, Clock, Plus, XCircle, X, AlertCircle, Upload, Loader2, CheckCircle2, Eye, Info, Sparkles } from "lucide-react";
import type { Menu } from "../../../types/menu";
import { uploadMultipleImages } from "../../../services/uploadService";
import ImageFieldInput from "../../../components/shared/ImageFieldInput";
import IdentityPreview from "./IdentityPreview";

interface Props {
  menu: Menu;
  onUpdate: (updates: Partial<Menu & { imageFile?: File }>) => void;
}

export default function MenuIdentityEditor({ menu, onUpdate }: Props) {
  const [name, setName] = useState(menu.name || "");
  const [description, setDescription] = useState(menu.description || "");
  const [type, setType] = useState(menu.type || "mixed");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState<string>(menu.image || "");
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [galleryUploadError, setGalleryUploadError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  
  // SEO fields
  const [metaTitle, setMetaTitle] = useState(menu.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(menu.metaDescription || "");
  const [keywordInput, setKeywordInput] = useState("");
  const [keywords, setKeywords] = useState<string[]>(menu.keywords || []);

  const removeKeyword = (keyword: string) => {
    const newKeywords = keywords.filter(k => k !== keyword);
    setKeywords(newKeywords);
    onUpdate({ keywords: newKeywords });
  };

  const addKeyword = () => {
    if (keywordInput.trim() && !keywords.includes(keywordInput.trim())) {
      const newKeywords = [...keywords, keywordInput.trim()];
      setKeywords(newKeywords);
      setKeywordInput("");
      onUpdate({ keywords: newKeywords });
    }
  };
  
  // Availability
  const [availableHours, setAvailableHours] = useState(
    menu.availableHours || { start: "09:00", end: "23:00" }
  );
  const [availableDays, setAvailableDays] = useState<string[]>(
    menu.availableDays || []
  );
  
  // Gallery
  const [gallery, setGallery] = useState(menu.gallery || []);

  // Dietary restrictions
  const [dietaryRestrictions, setDietaryRestrictions] = useState<("vegan" | "vegetarian" | "gluten-free" | "dairy-free" | "nut-free" | "sugar-free")[]>(
    (menu.dietaryRestrictions as any) || []
  );

  const DIETARY_RESTRICTION_OPTIONS = [
    { value: "vegan", label: "Vegano" },
    { value: "vegetarian", label: "Vegetariano" },
    { value: "gluten-free", label: "Sin Gluten" },
    { value: "dairy-free", label: "Sin Lácteos" },
    { value: "nut-free", label: "Sin Frutos Secos" },
    { value: "sugar-free", label: "Sin Azúcar" },
  ];

  const toggleDietaryRestriction = (restriction: "vegan" | "vegetarian" | "gluten-free" | "dairy-free" | "nut-free" | "sugar-free") => {
    const updated = dietaryRestrictions.includes(restriction)
      ? dietaryRestrictions.filter(r => r !== restriction)
      : [...dietaryRestrictions, restriction];
    setDietaryRestrictions(updated);
    onUpdate({ dietaryRestrictions: updated as any });
  };

  const toggleDay = (day: string) => {
    const newDays = availableDays.includes(day)
      ? availableDays.filter(d => d !== day)
      : [...availableDays, day];
    setAvailableDays(newDays);
    onUpdate({ availableDays: newDays });
  };

  const addGalleryImage = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    try {
      setGalleryUploading(true);
      setGalleryUploadError(null);

      const fileArray = Array.from(files);
      const uploadResults = await uploadMultipleImages(fileArray, {
        folder: "bartender/menus/gallery",
      });

      const newGalleryItems = uploadResults.map((result, index) => ({
        url: result.url,
        publicId: result.publicId,
        order: gallery.length + index,
      }));

      const newGallery = [...gallery, ...newGalleryItems];
      setGallery(newGallery);
      onUpdate({ gallery: newGallery });
    } catch (error: any) {
      console.error("Error uploading gallery images:", error);
      setGalleryUploadError(error.message || "Error al subir imágenes");
    } finally {
      setGalleryUploading(false);
    }
  };

  const removeGalleryImage = (index: number) => {
    const newGallery = gallery.filter((_, i) => i !== index);
    setGallery(newGallery);
    onUpdate({ gallery: newGallery });
  };

  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const dayLabels = {
    monday: "Lun",
    tuesday: "Mar",
    wednesday: "Mié",
    thursday: "Jue",
    friday: "Vie",
    saturday: "Sáb",
    sunday: "Dom"
  };

  return (
    <div className="p-6 rounded-2xl bg-[#161B22] border border-[#30363D] space-y-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-[#30363D]">
        <div className="p-2 bg-[rgba(240,180,41,0.12)] text-[#F0B429] rounded-xl">
          <Type size={18} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#E6EDF3] uppercase tracking-wider">
            Identidad de la Carta
          </h3>
          <p className="text-xs text-[#8B949E]">
            Personaliza el nombre, tipo, descripción y portada de tu carta digital
          </p>
        </div>
      </div>

      {/* Name */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider">
            Nombre de la Carta <span className="text-[#F85149]">*</span>
          </label>
          {name.length > 0 && (
            <span className="flex items-center gap-1 text-xs text-[#3FB950]">
              <CheckCircle2 size={12} /> Válido
            </span>
          )}
        </div>
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            onUpdate({ name: e.target.value });
          }}
          className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl px-3.5 py-2.5 text-xs text-[#E6EDF3] placeholder-[#8B949E] focus:border-[#F0B429] focus:ring-1 focus:ring-[#F0B429] transition-all outline-none"
          placeholder="Ej: Carta Nebula Signature"
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider">
            Descripción
          </label>
          <span className="text-xs text-[#8B949E]">{description.length}/500</span>
        </div>
        <textarea
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            onUpdate({ description: e.target.value });
          }}
          className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl px-3.5 py-2.5 text-xs text-[#E6EDF3] placeholder-[#8B949E] focus:border-[#F0B429] focus:ring-1 focus:ring-[#F0B429] transition-all outline-none resize-none h-20"
          placeholder="Describe la propuesta gastronómica o coctelera de esta carta..."
        />
      </div>

      {/* Type */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider block">
          Tipo de Carta
        </label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: "drink", label: "Bebidas & Bar" },
            { value: "food", label: "Cocina & Gastronomía" },
            { value: "mixed", label: "Carta Mixta" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setType(opt.value as any);
                onUpdate({ type: opt.value as any });
              }}
              className={`p-3 rounded-xl border text-xs font-semibold transition-all ${
                type === opt.value
                  ? "bg-[#21283A] border-[#F0B429] text-[#F0B429] shadow-sm"
                  : "bg-[#0D1117] border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3] hover:border-[#3D444D]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cover Image Upload (archivo directo en Guardar o URL opcional) */}
      <div className="p-3.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
        <ImageFieldInput
          label="Imagen de portada de la carta"
          value={coverUrl}
          file={selectedImageFile}
          aspectClass="aspect-[16/7]"
          helperText="PNG, JPG o WebP hasta 8 MB. Se sube al guardar la carta."
          onChangeFile={(file) => {
            setSelectedImageFile(file);
            onUpdate({ imageFile: file || undefined });
          }}
          onChangeUrl={(url) => {
            setCoverUrl(url);
            setSelectedImageFile(null);
            onUpdate({ image: url, imagePublicId: "", imageFile: undefined });
          }}
        />
      </div>

      {/* Dietary Restrictions */}
      <div className="space-y-3 pt-4 border-t border-[#30363D]">
        <label className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider block">
          Restricciones Dietéticas Generales
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {DIETARY_RESTRICTION_OPTIONS.map((option) => {
            const isSelected = dietaryRestrictions.includes(option.value as any);
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => toggleDietaryRestriction(option.value as any)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                  isSelected
                    ? "bg-[rgba(63,185,80,0.12)] border-[rgba(63,185,80,0.40)] text-[#3FB950]"
                    : "bg-[#0D1117] border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Availability Schedule */}
      <div className="space-y-3 pt-4 border-t border-[#30363D]">
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-[#F0B429]" />
          <label className="text-xs font-semibold text-[#E6EDF3] uppercase tracking-wider">
            Horarios y Días Habilitados
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-xs text-[#8B949E] block mb-1">Hora Inicio</span>
            <input
              type="time"
              value={availableHours.start}
              onChange={(e) => setAvailableHours({ ...availableHours, start: e.target.value })}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl px-3 py-2 text-xs text-[#E6EDF3] focus:border-[#F0B429] outline-none"
            />
          </div>
          <div>
            <span className="text-xs text-[#8B949E] block mb-1">Hora Fin</span>
            <input
              type="time"
              value={availableHours.end}
              onChange={(e) => setAvailableHours({ ...availableHours, end: e.target.value })}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl px-3 py-2 text-xs text-[#E6EDF3] focus:border-[#F0B429] outline-none"
            />
          </div>
        </div>

        <div>
          <span className="text-xs text-[#8B949E] block mb-2">Días Activos</span>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`py-2 rounded-lg border text-xs font-bold transition-all ${
                  availableDays.includes(day)
                    ? "bg-[#21283A] border-[#F0B429] text-[#F0B429]"
                    : "bg-[#0D1117] border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]"
                }`}
              >
                {dayLabels[day as keyof typeof dayLabels]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SEO Section */}
      <div className="space-y-3 pt-4 border-t border-[#30363D]">
        <div className="flex items-center gap-2">
          <Globe size={16} className="text-[#388BFD]" />
          <h4 className="text-xs font-bold text-[#E6EDF3] uppercase tracking-wider">
            Metadatos y SEO
          </h4>
        </div>

        <div className="space-y-2">
          <input
            type="text"
            value={metaTitle}
            onChange={(e) => {
              setMetaTitle(e.target.value);
              onUpdate({ metaTitle: e.target.value });
            }}
            className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl px-3.5 py-2 text-xs text-[#E6EDF3] placeholder-[#8B949E] focus:border-[#F0B429] outline-none"
            placeholder="Meta Title (para Google y redes sociales)"
          />
          <textarea
            value={metaDescription}
            onChange={(e) => {
              setMetaDescription(e.target.value);
              onUpdate({ metaDescription: e.target.value });
            }}
            className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl px-3.5 py-2 text-xs text-[#E6EDF3] placeholder-[#8B949E] focus:border-[#F0B429] outline-none resize-none h-14"
            placeholder="Meta Description..."
          />
        </div>
      </div>
    </div>
  );
}
