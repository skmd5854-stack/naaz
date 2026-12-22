# Firestore Security Specification (NShop)

## 1. Data Invariants
1. A `Product` document in `/products/{productId}` can only be created, price/title/image-updated, or deleted by a verified NShop Admin (`isAdmin()` with verified email).
2. A `Product` must always carry a valid ID (`^[a-zA-Z0-9_-]+$`), valid category (`Home & Kitchen`, `Electronics`, `Accessories`, `Food`, `Fertilizer`, `Clothing`), positive `price > 0`, `mrp >= price`, bounded strings/arrays, and server timestamp `request.time`.
3. A `WhatsAppOrder` in `/whatsappOrders/{orderId}` can be created when a customer initiates a WhatsApp chat or submits a chat note, strictly validated against schema bounds, with `status == 'Pending Chat'` and `createdAt == request.time`.
4. `WhatsAppOrder` documents may contain customer name/notes (PII), so `read`, `list`, `update`, and `delete` on `/whatsappOrders` are restricted strictly to `isAdmin()`.
5. No shadow/ghost fields are allowed on any write (`keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update).
6. A `Customer` profile in `/customers/{userId}` can only be created, read, or updated by the owning user (`request.auth.uid == userId`), with `role == 'customer'` immutable and zero cross-user PII leakage.
7. A `DeliveryZone` in `/deliveryZones/{zoneId}` is publicly readable for storefront checkout selection and can only be created, updated, or deleted by `isAdmin()` (`skmd5854@gmail.com`), enforcing `deliveryType == 'free' => charge == 0` and `deliveryType == 'paid' => charge > 0`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Product Create**: Anonymous user attempts `setDoc(/products/fake-1, validProduct)` -> DENIED.
2. **Unverified Email Admin Spoof**: User with `email: "skmd5854@gmail.com"` and `email_verified: false` attempts product write -> DENIED.
3. **Ghost Field Shadow Create on Product**: Admin/attacker injects `isFeaturedAdminHack: true` into `/products/p1` -> DENIED.
4. **Invalid Category Injection**: Product payload with `category: "Weapons"` -> DENIED.
5. **Negative / Zero Price Poisoning**: Product update setting `price: -100` -> DENIED.
6. **Price > MRP Corruption**: Product update setting `price: 5000, mrp: 500` -> DENIED.
7. **Unbounded 1MB String Attack**: Product title or order message exceeding maxLength -> DENIED.
8. **Malformed Document ID Poisoning**: Document ID containing slashes or spaces (`/products/bad id!`) -> DENIED.
9. **Timestamp Forgery**: Client passes a backdated `createdAt` instead of `serverTimestamp()` -> DENIED.
10. **Order Status Shortcutting on Create**: Shopper creates `/whatsappOrders/o1` with `status: "Dispatched"` -> DENIED.
11. **PII Blanket Read Attack**: Unauthenticated or non-admin user attempts `getDocs(/whatsappOrders)` or `get(/customers/otherUid)` -> DENIED.
12. **Self-Assigned Admin Escalation**: Non-admin user attempts `setDoc(/admins/myUid, { uid: "myUid", email: "evil@example.com" })` or `setDoc(/customers/myUid, { role: "admin" })` -> DENIED.
