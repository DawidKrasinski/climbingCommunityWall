# Media uploads

## Goal

Store user photos/videos in Supabase Storage; persist **bucket-relative paths** in Postgres (not full URLs).

## Limits (`src/lib/media.ts`)

| Rule | Value |
|------|--------|
| Max image size | 8 MB |
| Max video size | 50 MB |
| Max files per entity | 3 |
| Image types | jpeg, png, webp, gif |
| Video types | mp4, webm, quicktime |

## Storage layout

Bucket: `media` (`MEDIA_BUCKET` in `src/lib/mediaPaths.ts`)

Path pattern:

```
{kind}/{userId}/{mediaId}.{ext}
```

Example: `post/abc-uuid/def-uuid.jpg`

## Entity kinds

`MediaEntityKind`: `post`, `rock`, `route`, `session`, `event`, `partner_request`, `credential`, `training`

## Upload pipeline

1. `validateMediaFile()` — pure validation
2. `uploadMediaFile()` / `uploadMediaFiles()` — Supabase Storage upload
3. `prepareEntityMediaPaths()` — merge kept paths + new uploads (`prepareEntityMedia.ts`)
4. `mergeMediaPaths()` — cap at max files, dedupe

## Public URLs

`resolvePublicMediaUrl(supabaseUrl, bucket, path)` — for display  
`isStoredMediaPath()` — distinguish path vs legacy http/data URL

## Credentials visibility

Certificate photos hidden until verified: `visibleCredentialMediaUrls()` in `src/lib/profile/credentialMedia.ts`

## Key files

| File | Role |
|------|------|
| `src/lib/media.ts` | Validation + upload |
| `src/lib/mediaPaths.ts` | Path builders |
| `src/lib/prepareEntityMedia.ts` | Form submit helper |
| `src/components/media/MediaUploadField.tsx` | UI |

## Tests

- `src/lib/media.test.ts`
- `src/lib/mediaPaths.test.ts`
