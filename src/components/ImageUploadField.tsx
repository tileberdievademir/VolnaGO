import { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { Button, Input } from './ui';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  fallbackSrc?: string;
  aspect?: 'cover' | 'square';
  maxWidth?: number;
  hint?: string;
}

async function compressImageFile(file: File, maxWidth: number): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Выберите файл изображения (JPG, PNG или WebP)');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Размер файла не должен превышать 12 МБ');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Неподдерживаемый формат изображения'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ImageUploadField({
  label,
  value,
  onChange,
  fallbackSrc = '/images/events/other.jpg',
  aspect = 'cover',
  maxWidth = 1200,
  hint,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const previewSrc = value || fallbackSrc;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file, maxWidth);
      onChange(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Ошибка загрузки изображения');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <label className="block text-sm font-medium text-ink">{label}</label>

      <div className="flex flex-col gap-4 rounded-2xl border border-surface-border bg-surface-muted/50 p-4 sm:flex-row sm:items-center">
        {/* Live Preview */}
        <div
          className={`shrink-0 overflow-hidden rounded-xl border border-surface-border bg-surface-muted ${
            aspect === 'square' ? 'h-24 w-24' : 'aspect-[16/10] w-full sm:w-44'
          }`}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt="Предпросмотр изображения"
              className="h-full w-full object-cover"
              onError={(e) => {
                if (fallbackSrc && e.currentTarget.src !== fallbackSrc) {
                  e.currentTarget.src = fallbackSrc;
                }
              }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <ImageIcon className="h-7 w-7" />
            </div>
          )}
        </div>

        {/* Upload controls + optional URL */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Загрузить фото с компьютера
            </Button>
            {value && value !== fallbackSrc && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange(fallbackSrc)}
              >
                <Trash2 className="h-4 w-4" />
                Сбросить
              </Button>
            )}
          </div>

          <Input
            placeholder="Или вставьте ссылку URL (https://... или /images/...)"
            value={value.startsWith('data:image/') ? '' : value}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            hint={
              value.startsWith('data:image/')
                ? 'Загружено фото с компьютера (оптимизировано для быстрой загрузки).'
                : hint || 'Поддерживаются JPG, PNG, WebP (автоматическое сжатие) или прямая ссылка.'
            }
          />

          {uploadError && <p className="text-xs font-medium text-red-600">{uploadError}</p>}
        </div>
      </div>
    </div>
  );
}
