import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { formatPKR } from '../data/seed';
import { CartItem, MenuItem, Restaurant } from '../types/app';
import { SafeImage } from './SafeImage';

interface CustomizeModalProps {
  dish: MenuItem | null;
  restaurant: Restaurant | null;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export function CustomizeModal({ dish, restaurant, onClose, onAddToCart }: CustomizeModalProps) {
  const [selectedSizeId, setSelectedSizeId] = useState('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (dish) {
      setSelectedSizeId(dish.sizes[0]?.id ?? '');
      setSelectedAddonIds([]);
      setNotes('');
      setQty(1);
    }
  }, [dish?.id]);

  if (!dish || !restaurant) return null;

  const activeSize = dish.sizes.find((s) => s.id === selectedSizeId) ?? dish.sizes[0];
  const addonTotal = dish.addons
    .filter((a) => selectedAddonIds.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  const unitPrice = dish.price + (activeSize?.extraPrice ?? 0) + addonTotal;
  const lineTotal = unitPrice * qty;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const addonLabels = dish.addons
      .filter((a) => selectedAddonIds.includes(a.id))
      .map((a) => a.label);
    const id = `${dish.id}-${activeSize?.id ?? 'default'}-${[...selectedAddonIds].sort().join(',')}-${notes.trim()}`;

    onAddToCart({
      id,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      menuItemId: dish.id,
      name: dish.name,
      image: dish.image,
      unitPrice,
      qty,
      sizeLabel: activeSize?.label ?? 'Regular',
      addonLabels,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${dish.name}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-light-surface shadow-2xl md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-44 w-full shrink-0 bg-light-surface-container sm:h-48 md:h-52">
          <SafeImage src={dish.image} alt={dish.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization modal"
            className="absolute right-3.5 top-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-light-surface text-light-on-surface shadow-md hover:bg-light-surface-container cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant pb-4">
            <div>
              <p className="text-xs font-semibold text-brand-magenta">{restaurant.name}</p>
              <h2 className="mt-0.5 font-headline text-xl font-bold text-light-on-surface">
                {dish.name}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-light-on-surface-variant md:text-sm">
                {dish.description}
              </p>
            </div>
            <span className="shrink-0 font-mono text-sm font-semibold text-light-on-surface tabular-nums">
              {formatPKR(dish.price)}
            </span>
          </div>

          <fieldset className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <legend className="text-sm font-semibold text-light-on-surface">
                Portion Size
              </legend>
              <span className="rounded-full bg-light-secondary-container px-2.5 py-0.5 text-xs font-semibold text-brand-magenta">
                Required
              </span>
            </div>
            {dish.sizes.map((size) => {
              const checked = size.id === activeSize?.id;
              return (
                <label
                  key={size.id}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                    checked
                      ? 'border-brand-magenta bg-light-secondary-container/40'
                      : 'border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="modal-size"
                      checked={checked}
                      onChange={() => setSelectedSizeId(size.id)}
                      className="h-4 w-4 accent-brand-magenta"
                    />
                    <span className="text-sm font-medium text-light-on-surface">{size.label}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-light-on-surface-variant tabular-nums">
                    {size.extraPrice === 0 ? 'Included' : `+ ${formatPKR(size.extraPrice)}`}
                  </span>
                </label>
              );
            })}
          </fieldset>

          {dish.addons.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <legend className="text-sm font-semibold text-light-on-surface">
                  Add-ons &amp; Extras
                </legend>
                <span className="text-xs text-light-on-surface-variant">Optional</span>
              </div>
              {dish.addons.map((addon) => {
                const checked = selectedAddonIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                      checked
                        ? 'border-brand-magenta bg-light-secondary-container/30'
                        : 'border-light-outline-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="h-4 w-4 rounded accent-brand-magenta"
                      />
                      <span className="text-sm text-light-on-surface">{addon.label}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-light-on-surface tabular-nums">
                      + {formatPKR(addon.price)}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-notes" className="text-sm font-semibold text-light-on-surface">
              Special Instructions
            </label>
            <textarea
              id="modal-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Make it less spicy, no onions, ring the bell..."
              className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-brand-magenta focus:outline-none"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-light-outline-variant bg-light-surface px-5 py-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant px-2 py-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-light-on-surface hover:bg-light-surface-container cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-5 text-center text-sm font-semibold tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              aria-label="Increase quantity"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-brand-magenta hover:bg-light-secondary-container cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex flex-1 items-center justify-between rounded-full bg-brand-magenta px-5 py-3 text-on-brand-magenta shadow-sm transition-colors hover:bg-light-primary cursor-pointer"
          >
            <span className="text-sm font-semibold">Add to Cart</span>
            <span className="font-mono text-xs font-semibold tabular-nums">
              {formatPKR(lineTotal)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
