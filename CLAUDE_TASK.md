# TripDesigner Phase 4: Write-in Options, Booked Status, Slot-level AI

## TASK 1: Data Model Updates

### Update `src/lib/types.ts`
Add to ActivityOption:
```typescript
isCustom?: boolean;        // true if user wrote this in
isBooked?: boolean;        // true if someone booked it
bookedBy?: string;         // who booked it
createdBy?: string;        // who added this option (for custom ones)
```

Add new type for slot-level storage:
```typescript
export interface SlotOptions {
  [slotId: string]: ActivityOption[];  // merged AI + custom options
}
```

## TASK 2: Update Storage

### Update `src/lib/tripStorage.ts`
Add to SavedTrip:
```typescript
customOptions?: SlotOptions;  // user-added options per slot
bookedOptions?: string[];     // array of option IDs that are booked
```

Update `saveTrip` to accept these fields.

## TASK 3: Write-in Options Component

### Create `src/components/itinerary/WriteInOption.tsx`
Simple form to add custom option:
- Title input
- Description textarea  
- Estimated cost (optional)
- "Add Option" button

Style: iOS native, slides in or appears inline below existing options.

## TASK 4: Update ItineraryPage

### Add state for custom options and booked status
```typescript
const [customOptions, setCustomOptions] = useState<SlotOptions>({});
const [bookedIds, setBookedIds] = useState<string[]>([]);
```

### Load from localStorage on mount
```typescript
useEffect(() => {
  const saved = getTripById(tripId);
  if (saved?.customOptions) setCustomOptions(saved.customOptions);
  if (saved?.bookedOptions) setBookedIds(saved.bookedOptions);
}, []);
```

### Merge AI options + custom options for display
```typescript
const getSlotOptions = (slotId: string, aiOptions: ActivityOption[]) => {
  const custom = customOptions[slotId] || [];
  return [...aiOptions, ...custom];
};
```

### Add "Add Option" button per slot
Below the 2 AI options, add:
```
+ Add your own option
```

Tapping opens WriteInOption form. On save:
- Add to customOptions[slot.id]
- Save to localStorage
- Persist to Supabase if cloud trip

### Add "Booked" toggle on each option
Checkmark or "✓ Booked" button on each option card.
When toggled:
- Add/remove from bookedIds
- Set option.isBooked = true
- Set option.bookedBy = currentUser.name
- Save to storage

Visually distinct style for booked options (green check, strikethrough or highlighted).

## TASK 5: "New Options" AI Generation

### Add button per slot: "✨ Get more ideas"
Only shows if slot has < 4 options AND not booked yet.

### Create `src/lib/generateSlotOptions.ts`
```typescript
export async function generateSlotOptions(
  destination: string,
  dayNumber: number,
  slotType: string,
  existingOptions: ActivityOption[],
  tripVibes: string[],
  budget: string
): Promise<ActivityOption[]> {
  // Call AI with specific prompt for just this slot
  const prompt = `Generate 2 new activity options for ${destination}, Day ${dayNumber}, ${slotType}.
  
Existing options (don't duplicate):
${existingOptions.map(o => o.title).join(', ')}

Vibe: ${tripVibes.join(', ')}
Budget: ${budget}

Return JSON array of 2 ActivityOption objects.`;

  // Returns 2 new options from AI
}
```

### On "Get more ideas" click:
1. Show spinner
2. Call generateSlotOptions
3. Add returned options to customOptions[slot.id]
4. Save to storage

## TASK 6: Visual Updates

### OptionCard updates
- Show "Custom" badge on write-in options
- Show "✓ Booked by [name]" if booked
- Booked options get muted/grayed style or green highlight
- Booked status toggle button

### Slot header updates  
- Show count: "3 options, 1 booked"
- "Add option" link
- "Get more ideas" link (if < 4 options)

## TASK 7: Auth Migration Prep (after above is done)

Don't wait for response — proceed immediately to:

1. Supabase Auth setup (email/password)
2. User accounts table
3. Migrate trips to have owner_user_id
4. Friend system with email invites
5. Personal trip history/log

## Quality Bar
- TypeScript strict
- Build passes
- iOS native styling
- All state persists to localStorage + Supabase
- Booked status synced in real-time
