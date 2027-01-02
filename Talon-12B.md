# Talon · Android release checklist

From PowerShell in your Talon folder, run `node scripts/talon-check.cjs`. It updates app.json and eas.json, checks Expo settings and installed versions, checks TypeScript and creates a temporary Android production bundle. It removes the temporary bundle when finished. It does not sign, publish or upload the app.

Review the Android package before building. The default is `com.kencakes.talon`. Keep your existing ID for updates. The build profile is `talon-apk`.

## On your phone

- [ ] Export a fresh backup in Settings. Copy it somewhere private outside the phone.
- [ ] Open the backup preview and check both bird names and the record counts. Cancel without replacing the journal.
- [ ] Compare Jef and Marcel on Home with the same date in Daily log and Calendar.
- [ ] Check an existing shared catch in Statistics if available.
- [ ] Open Season and preview a report. Check the names and dates.
- [ ] Switch themes, restart and check that the choice persists.
- [ ] Run `git status --short` before committing. Keep private backups and credentials out of Git.

## After installing the APK

Keep Expo Go and its data until you verify the APK. Start the installed app with Metro stopped. Verify the icon, splash screen, offline startup, backup import, photos, record counts and report export. Reopen the app and check that the imported records are still present.
