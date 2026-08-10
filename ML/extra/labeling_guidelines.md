# Labeling Guidelines

Purpose: keep Week 2 labeling consistent while using pre-label suggestions to speed up review.

## Locked category list

Use these labels exactly, with this spelling and punctuation:

- Battery Issue
- Delivery Issue
- Packaging Issue
- Missing Item
- Physical Damage
- Wrong Product
- Defective Product
- Irrelevant/Unclear

Do not use `Irrelevent`, `Irrelevant or Unclear`, or any other variation.

## Labeling workflow

1. Generate a pre-label suggestion with the keyword rules.
2. Manually review and correct every row before finalizing the dataset.
3. Target 5,000 to 10,000 rows total, preferably in batches of 500.
4. Re-check a random sample of 100 rows after a break to measure consistency.

The keyword function is only a starting point. The human-reviewed label is the final source of truth.

## One-line rule per category

- Battery Issue: mentions battery, charge, power, charging, will not start, or dies quickly.
- Delivery Issue: mentions late delivery, not delivered, courier, tracking, or arrival delays.
- Packaging Issue: mentions torn box, damaged packaging, broken seal, bubble wrap, or packing defects.
- Missing Item: explicitly says an item is missing, absent, or not included.
- Physical Damage: mentions broken, cracked, dented, scratched, bent, or damaged on arrival.
- Wrong Product: product differs from what was ordered or described.
- Defective Product: product arrives but does not work, malfunctions, or fails despite correct delivery.
- Irrelevant/Unclear: spam, unrelated text, or a complaint too vague/short to classify.

## Priority rules

Use a simple rule-based priority tag after category assignment:

- High: Battery Issue, Defective Product, Physical Damage, Missing Item
- Medium: Delivery Issue, Wrong Product, Packaging Issue
- Low: Irrelevant/Unclear

If a complaint matches multiple categories, choose the most user-impacting one first:

- Missing Item beats Packaging Issue.
- Defective Product beats Wrong Product if the item was correct but unusable.
- Physical Damage beats Packaging Issue if the damage is on the item itself.
- Battery Issue beats Defective Product when the main failure is battery/power related.

## Department mapping rules

Map each final category to a handling team:

- Battery Issue -> QA / Product Support
- Defective Product -> QA / Product Support
- Physical Damage -> Returns / QA
- Missing Item -> Operations / Fulfillment
- Wrong Product -> Operations / Fulfillment
- Delivery Issue -> Logistics / Shipping
- Packaging Issue -> Logistics / Packaging
- Irrelevant/Unclear -> Manual Review / Ignore for modeling

## Notes for review

- Keep negations like `not`, `no`, `never`, and `cannot` because they change meaning.
- If the text is extremely short or ambiguous, choose `Irrelevant/Unclear` and add a note.
- Do not overfit the rules; the goal is a clean labeled dataset, not perfect taxonomy design.

## Suggested CSV columns

- `id`
- `text`
- `category`
- `priority`
- `department`
- `review_notes`
