## Fix Plan - Fable Bug Fixes - COMPLETE

All five issues have been addressed:

### Issue A: Guest chat ✅ FIXED
- **File**: `src/app/api/chat/route.ts`
- Guests can chat with public characters; conversations persisted in localStorage
- Authenticated users use existing Supabase conversation service
- Private characters inaccessible to guests (403 error)

### Issue B: Guest image uploads and migration ✅ FIXED
- **Files**: `media-service.ts`, `images/route.ts`, `account/route.ts`
- `uploadGuestCharacterImage()` now accepts optional `guestSessionId` parameter
- Cookie-based session ID passed from `images/route.ts` to storage
- `account/route.ts` accepts `guestSessionId` from client and passes to `migrateGuestImages()`
- Migration from guest to user ownership works correctly on registration

### Issue C: Multiple conversations per character ✅ FIXED
- **File**: `src/server/services/conversation-service.ts`
- `ensureConversationForCharacter()` now always creates new conversation
- Removed existing conversation check that prevented multiple conversations

### Issue D: Account deletion ✅ FIXED
- **File**: `src/app/api/account/route.ts` DELETE handler
- Implemented actual profile deletion via Supabase client
- FK cascades handle: gallery_items (delete), conversations (set null), memories (set null)

### Issue E: Private character image security ⚠️ REQUIRES APPROVAL
- **Problem**: `character-images` bucket has `public = true`, exposing private characters' images
- **Required change**: Set bucket `public = false` + add owner-only RLS policies
- **Not implemented**: Per restriction "Do not change bucket visibility or storage policies without approval"

### Build Verification
- **TypeScript**: ✅ Compiles successfully
- **ESLint**: ✅ 0 errors (9 pre-existing warnings)
- **Next.js Build**: ✅ Turbopack build completes successfully

### Files Changed (7 files)
1. `src/app/api/chat/route.ts` - Guest chat flow
2. `src/server/services/media-service.ts` - Guest upload with session ID
3. `src/app/api/images/route.ts` - Cookie session ID passed to upload
4. `src/app/api/account/route.ts` - Guest session ID + account deletion
5. `src/server/services/conversation-service.ts` - Multiple conversations
6. `supabase/migrations/001_profiles_auth.sql` - Fixed policy quoting
7. `docs/PROGRESS.md` - SQL syntax reconciliation note
