import { useId } from 'react';

import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { RadioCard } from '../components/ui/radio-card.js';

/** An address the customer saved from an earlier order. */
export interface SavedAddress {
  id: string;
  label: string;
  line1: string;
}

export interface AddressPickerProps {
  addresses: SavedAddress[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  deliveryNote: string;
  onDeliveryNoteChange: (text: string) => void;
}

/** Saved addresses to deliver to, and instructions for the courier. */
export function AddressPicker({ addresses, selectedId, onSelect, deliveryNote, onDeliveryNoteChange }: AddressPickerProps) {
  const groupId = useId();
  const noteId = useId();
  return (
    <section className="flex flex-col gap-3">
      <h2 id={groupId} className="text-lg font-semibold">
        Deliver to
      </h2>
      <div role="radiogroup" aria-labelledby={groupId} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {addresses.map((address) => (
          <RadioCard key={address.id} checked={address.id === selectedId} onSelect={() => onSelect(address.id)}>
            <span className="font-medium">{address.label}</span>
            <span className="text-muted-foreground">{address.line1}</span>
          </RadioCard>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={groupId}>Delivery instructions</Label>
        <Input
          id={noteId}
          placeholder="Gate code, or where to leave it"
          value={deliveryNote}
          onChange={(event) => onDeliveryNoteChange(event.target.value)}
        />
      </div>
    </section>
  );
}
