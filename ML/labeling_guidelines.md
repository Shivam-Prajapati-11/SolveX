# Labeling Guidelines

Purpose: keep Week 2 labeling consistent while using pre-label suggestions to speed up review.

## Locked Phase 1 category list

Use these labels exactly, with this spelling and punctuation:

- Battery Issue
- Charging Issue
- Power Issue
- Performance Issue
- Connectivity Issue
- Software Issue
- Display Issue
- Audio Issue
- Delivery Issue
- Packaging Issue
- Missing Item
- Physical Damage
- Wrong Product
- Defective Product
- Build Quality Issue
- Product Quality Issue
- Compatibility Issue
- Feature Issue
- Product Information Issue
- Return/Refund Issue
- Warranty/Service Issue
- Irrelevant or Unclear

Do not use misspelled or slash-separated variants of the unclear-category label.

## Labeling workflow

1. Generate a Phase 1 category suggestion with the keyword rules.
2. Manually review and correct every row before finalizing the dataset.
3. Target 5,000 to 10,000 rows total, preferably in batches of 500.
4. Re-check a random sample of 100 rows after a break to measure consistency.

The keyword function is only a starting point. The human-reviewed label is the final source of truth.

## One-line rule per category

- Battery Issue: mentions battery life, capacity, draining, or holding charge.
- Charging Issue: mentions charging, charger, charging speed, or charging port.
- Power Issue: mentions powering on, shutting down, or losing power.
- Performance Issue: mentions slowness, lag, freezing, or poor performance.
- Connectivity Issue: mentions Wi-Fi, Bluetooth, pairing, or dropped connections.
- Software Issue: mentions software, firmware, apps, operating systems, or updates.
- Display Issue: mentions screens, displays, pixels, flickering, or brightness.
- Audio Issue: mentions speakers, microphones, sound, or audio quality.
- Delivery Issue: mentions late delivery, not delivered, courier, tracking, or arrival delays.
- Packaging Issue: mentions torn box, damaged packaging, broken seal, bubble wrap, or packing defects.
- Missing Item: explicitly says an item is missing, absent, or not included.
- Physical Damage: mentions broken, cracked, dented, scratched, bent, or damaged on arrival.
- Wrong Product: product differs from what was ordered or described.
- Defective Product: product arrives but does not work, malfunctions, or fails despite correct delivery.
- Build Quality Issue: mentions loose parts, weak construction, poor materials, or durability.
- Product Quality Issue: general quality complaints without a more specific category.
- Compatibility Issue: product does not work with another device, accessory, or platform.
- Feature Issue: a specific advertised or expected feature does not work.
- Product Information Issue: listing, description, or specifications are incorrect.
- Return/Refund Issue: concerns returns, rejected returns, or delayed refunds.
- Warranty/Service Issue: concerns warranty claims, repairs, or service centers.
- Irrelevant or Unclear: positive, unrelated, or insufficiently specific text.

## Phase 1 scope

Assign exactly one specific category per review. Do not assign priority,
department, routing, or resolution fields in Phase 1. Prefer the most specific
category and use `Defective Product` only as a fallback when no more specific
technical category applies.

## Notes for review

- Keep negations like `not`, `no`, `never`, and `cannot` because they change meaning.
- If the text is extremely short or ambiguous, choose `Irrelevant or Unclear`.
- Do not overfit the rules; the goal is a clean labeled dataset, not perfect taxonomy design.

## Suggested CSV columns

- `id`
- `text`
- `category`
