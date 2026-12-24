# Firestore data model

Firestore stores public site content and email delivery receipts in these collections. Treat document IDs as opaque strings. New dogs and litters receive generated IDs. Page documents use stable slugs.

| Collection | Contents |
| --- | --- |
| `dogs/{id}` | A dog profile with registered name (`rname`), call name (`cname`), and gender. Optional fields include comments, birth date, sire and dam IDs and names, price, placement status, OFA record URL, pedigree, accomplishments, and photos. |
| `pages/{slug}` | An ordered `dogIds` array. The slugs are `boys`, `girls`, `available` (companions), `showavailable`, and `adultavailable`. A missing page or an empty array gives an empty listing. Page documents also carry a display name, slug, and update time. Older records can supply `legacyPageName`. |
| `litters/{id}` | Title, stage (`Current`, `Upcoming`, or `Past`), description, expected and born dates, sire, dam, updates, and an integer revision for detecting competing edits. Each parent stores a name and an optional linked dog ID. Updates carry a date, note, photo URL, storage path, caption, and optional cover flag. |
| `inquiryReceipts/{id}` | Server-only writes. A random per-submission ID, delivery status, update time, expiry and, for new submissions, attempt count. An unsuccessful send can include a fixed failure category. Only the sending function handles the questionnaire body in memory. Editors can inspect receipts. |

The retired `inquiries` collection is closed to clients. See the [release and cleanup instructions](../README.md#questionnaire-email-and-retention) for historical data.

## Dog records

- Writers store gender as the number `1` for male or `0` for female. The reader also recognizes the corresponding booleans and strings. Missing, null, or unrecognized values stay unknown. The editor requires a selection before saving profile changes.
- Firestore stores the dog's birth date and audit timestamps as timestamps. Imported date strings are accepted on read. Parent links and names are independent so an unlinked parent can still be shown. Placement status, when present, is `reserved` or `sold`.
- Accomplishments contain a title, date, and note. Imported pedigree entries contain an ancestor's position, name, URL, and photo. Public profiles may have neither field.
- Gallery actions own the `photos` array. Its first entry is the default. Each entry stores a stable photo ID, card and detail URLs, optional storage paths, and a comment. The writer mirrors the default into the profile image fields for compatibility.
- A missing `photos` field lets the reader use older card/detail fields or a single `profileImageUrl`. An explicit empty array represents a cleared gallery. Preserve that distinction in imports and fixtures.
- Linked dog IDs, page order, and photo IDs are persisted references. Preserve them when copying records between environments.

The [dog reader](../src/app/firebase/firestore-public-data.service.ts), [admin writer](../src/app/firebase/firestore-admin-data.service.ts), [litter model](../src/app/litters/litter.ts), and [access rules](../firestore.rules) define the current behavior. For the original numeric-ID design, see the [migration history](migrations/README.md).
