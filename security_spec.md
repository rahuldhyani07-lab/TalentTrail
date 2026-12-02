# TalentTrail Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. All workspace documents (`/users/{userId}` and subcollections `/requisitions`, `/candidates`, `/interviewers`, `/interviews`) belong strictly to a verified Google-authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Every document in subcollections must include `ownerId == request.auth.uid`, immutable `createdAt == request.time` on creation, and `updatedAt == request.time` on both create and update.
3. Candidates contain PII (`email`, `phone`) and are never readable or listable by any user other than `userId == request.auth.uid`.
4. Candidate records cannot exist without an existing parent requisition (`existsAfter` check on `/users/{userId}/requisitions/{requisitionId}`).
5. Interview records cannot exist without valid `candidateId`, `requisitionId`, and `interviewerId` documents in the same user workspace (`existsAfter` check).
6. Terminal candidate stages (`Joined`, `Rejected`) are immutable once reached.
7. Every array (`requiredSkills`, `skills`, `stageHistory`, `activityLog`) is strictly bounded in size.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get` or `list` on `/users/userA/candidates`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a requisition.
3. **Owner Spoofing**: User A attempts to create a candidate under `/users/userA/candidates/CAN-999` with `ownerId: "userB"`.
4. **Shadow Field Injection (Create)**: Payload includes valid requisition fields plus `"isAdmin": true`.
5. **Shadow Field Injection (Update)**: Update requisition with `{ openings: 3, updatedAt: serverTimestamp(), secretFlag: true }`.
6. **Orphan Candidate**: Create candidate referencing non-existent `requisitionId: "REQ-DOES-NOT-EXIST"`.
7. **Orphan Interview**: Create interview referencing non-existent `interviewerId: "INT-FAKE"`.
8. **ID Poisoning**: Attempt `setDoc` with document ID `"bad id with spaces and / slashes"` or > 128 chars.
9. **Array Overflow (DoW)**: Attempt to write a candidate with 50 skills (> 30 limit) or 100 activityLog items (> 50 limit).
10. **Client Timestamp Forgery**: Create or update a document with a backdated `createdAt` or `updatedAt` instead of `request.time`.
11. **Terminal State Bypass**: Attempt to update a candidate whose existing `stage` is `"Joined"` or `"Rejected"`.
12. **Blanket List Scrape**: Attempt `list` on `/users/userA/candidates` without matching `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.
