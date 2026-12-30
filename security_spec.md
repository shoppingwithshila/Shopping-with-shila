# Shopping With Shila — Firestore Security Specification

## 1. Data Invariants

1. **Single Verified Admin Authority**: Only an authenticated Google account with `request.auth.token.email == 'shoppingwithshila@gmail.com'` AND `request.auth.token.email_verified == true` may create, update, or delete products, categories, banners, and site settings, or read/delete newsletter subscribers.
2. **Draft Confidentiality**: Public visitors may only `get` or `list` products where `published == true` and categories/banners where `active == true`. Draft/inactive records are visible exclusively to the verified admin.
3. **Strict Schema Enforcement**: Every write rejects unexpected shadow/ghost keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), enforces string length bounds, bounds array sizes, enforces `https://` URL prefixes on affiliate URLs, and rejects client-forged timestamps (`request.time`).
4. **Immutable Ownership & Timestamps**: `ownerId` must match `request.auth.uid` on creation and cannot be modified on update. `createdAt` is immutable after creation.
5. **PII Isolation**: Newsletter `subscribers` allow validated anonymous `create` only; `get`, `list`, `update`, and `delete` are strictly locked to the verified admin.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)

1. **Spoofed Unverified Admin Email**: `auth = { email: 'shoppingwithshila@gmail.com', email_verified: false }` creating `/products/p1`.
2. **Different Authenticated Google User**: `auth = { email: 'other@gmail.com', email_verified: true }` updating `/settings/site`.
3. **Shadow Field Injection on Create**: Valid admin creating `/products/p2` with extra field `isFeaturedHack: true`.
4. **Owner UID Spoofing**: Valid admin creating `/products/p3` with `ownerId: 'different-uid'`.
5. **Non-HTTPS Affiliate URL**: Valid admin creating `/products/p4` with `affiliateUrl: 'javascript:alert(1)'`.
6. **Oversized Document ID Poisoning**: Valid admin writing `/products/` + 200-char ID string.
7. **Array Bombing**: Valid admin creating `/products/p5` with `images` array containing 25 entries.
8. **Value Poisoning on Update**: Valid admin updating `discountedPrice` to a string `"free"`.
9. **Immutable Timestamp Tampering**: Valid admin updating `/products/p1` with `createdAt` modified.
10. **Unpublished Product Leak**: Public visitor calling `get` or `list` on a product with `published == false`.
11. **Subscriber PII Scraping**: Unauthenticated or non-admin signed-in user calling `list` on `/subscribers`.
12. **Malformed Newsletter Email**: Public visitor creating `/subscribers/s1` with `email: 'not-an-email'`.
