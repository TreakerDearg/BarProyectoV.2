import { useEffect, useState } from "react";
import { Image as ImageIcon, Link2, Trash2, Upload } from "lucide-react";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

interface ImageFieldInputProps {
  label?: string;
  value?: string;
  file?: File | null;
  aspectClass?: string;
  helperText?: string;
  onChangeFile: (file: File | null) => void;
  onChangeUrl: (url: string) => void;
}

export default function ImageFieldInput({
  label = "Imagen",
  value = "",
  file = null,
  aspectClass = "aspect-[16/9]",
  helperText = "PNG, JPG o WebP hasta 8 MB. También puedes pegar una URL directa.",
  onChangeFile,
  onChangeUrl,
}: ImageFieldInputProps) {
  const [blobPreview, setBlobPreview] = useState<string>("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [imgLoadError, setImgLoadError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  useEffect(() => {
    if (!file) {
      setBlobPreview("");
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setBlobPreview(nextUrl);
    setImgLoadError(false);
    return () => {
      URL.revokeObjectURL(nextUrl);
    };
  }, [file]);

  const preview = blobPreview || value.trim();

  const handleFile = (picked: File | null) => {
    if (!picked) return;
    if (!ALLOWED_TYPES.includes(picked.type)) {
      setUrlError("Formato no soportado. Usa PNG, JPG o WebP.");
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setUrlError("La imagen supera el máximo de 8 MB.");
      return;
    }
    setUrlError(null);
    setImgLoadError(false);
    onChangeFile(picked);
  };

  const handleRemove = () => {
    setUrlError(null);
    setImgLoadError(false);
    onChangeFile(null);
    onChangeUrl("");
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ImageIcon size={14} className="text-[var(--dash-gold-text)]" />
          <span className="text-xs font-semibold text-[var(--dash-text)]">
            {label}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--dash-gold-text)] hover:underline"
        >
          <Link2 size={12} />
          {showUrlInput ? "Ocultar URL" : "Usar URL"}
        </button>
      </div>

      {preview && !imgLoadError ? (
        <div
          className={`relative w-full overflow-hidden rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] ${aspectClass}`}
        >
          <img
            src={preview}
            alt="Vista previa"
            className="h-full w-full object-cover"
            onError={() => setImgLoadError(true)}
          />
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--dash-surface)]/95 border border-[var(--dash-border)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)]">
              <Upload size={12} />
              Cambiar
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => handleFile(e.target.files?.[0] || null)}
              />
            </label>
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Quitar imagen"
              className="p-1.5 rounded-lg bg-[var(--dash-surface)]/95 border border-[var(--dash-danger-border)] text-[var(--dash-danger-text)]"
            >
              <Trash2 size={13} />
            </button>
          </div>
          {file && (
            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-[var(--dash-surface)]/90 border border-[var(--dash-border)] text-[10px] font-medium text-[var(--dash-text)] truncate max-w-[85%]">
              Archivo listo: {file.name}
            </span>
          )}
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0] || null);
          }}
          className={`flex flex-col items-center justify-center gap-1.5 py-5 px-4 rounded-xl border border-dashed cursor-pointer transition-colors text-center ${
            dragging
              ? "border-[var(--dash-gold)] bg-[var(--dash-gold-tint)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-gold-border)]"
          }`}
        >
          <Upload size={18} className="text-[var(--dash-text-muted)]" />
          <p className="text-xs font-medium text-[var(--dash-text)]">
            Subir imagen o arrastrar aquí
          </p>
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            {helperText}
          </p>
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFile(e.target.files?.[0] || null)}
          />
        </label>
      )}

      {(showUrlInput || imgLoadError) && (
        <div className="space-y-1">
          <input
            type="url"
            value={value}
            onChange={(e) => {
              setImgLoadError(false);
              setUrlError(null);
              if (file) onChangeFile(null);
              onChangeUrl(e.target.value);
            }}
            placeholder="https://ejemplo.com/imagen.jpg"
            className="w-full rounded-xl px-3 py-2 text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)] focus:outline-none focus:border-[var(--dash-gold-border)]"
          />
          {imgLoadError && (
            <p className="text-[11px] text-[var(--dash-danger-text)]">
              No se pudo cargar esa URL. Verifica el enlace o sube un archivo.
            </p>
          )}
        </div>
      )}

      {urlError && (
        <p className="text-[11px] text-[var(--dash-danger-text)]">{urlError}</p>
      )}
    </div>
  );
}
