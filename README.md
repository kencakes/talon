<div align="center">
  <img src="docs/images/feather.png" width="86" alt="">
  <h1>Talon</h1>
  <p><strong>An offline falconry journal for Android</strong></p>
  <p>Built for Jef and Marcel, two Harris’s hawks.</p>
  <p>
    <a href="#a-day-with-talon">Daily log</a> ·
    <a href="#season-reports">Season reports</a> ·
    <a href="#running-locally">Setup</a> ·
    <a href="#backups-and-privacy">Backups</a>
  </p>
</div>

---

<img align="right" src="docs/images/dashboard.webp" width="230" alt="Talon dashboard with photographs of Jef and Marcel. Both daily logs are complete. Jef weighs 730 g and Marcel weighs 735 g.">

## A day with Talon

I built Talon to answer three questions at a glance. How much does each hawk weigh today? What changed since yesterday? Whose log still needs filling in?

**At the scales**  
Record the time and weight in grams. The dashboard shows the change since yesterday and gives each bird a shortcut to today’s entry.

**At feeding time**  
Choose quail, pigeon or day-old chick. Enter grams or pieces and record any quarry eaten separately. Unweighed pieces stay separate from gram totals.

**In the field**  
Log the species, quantity and birds involved. If Jef and Marcel catch one rabbit together, both profiles show participation and the season total goes up by one.

**Looking back**  
Open a date in the calendar to review weigh-ins, feedings, catches and notes. Each bird also has a profile with a photograph, identification details, flying weights and deworming history.

<br clear="all">

## Season reports

Compare both hawks or select one bird. Tap a point on the weight graph to see the date, time and change from the previous reading.

| View | What it shows |
| --- | --- |
| Weight | Daily fluctuations, average weight and change across the selected period |
| Feeding | Daily intake, food types and the split between provided food and quarry eaten |
| Hunting | Monthly kills, shared catches, quarry distribution and the best recorded day |
| Weight and catches | Recorded kills grouped by month or by 25 g weight range |

Choose **7 days**, **30 days**, **90 days**, **Season**, **1 year** or **All**. Set the season dates in Settings, then open **Statistics → Season → Preview report** to review and export a PDF.

<details>
<summary>How Talon calculates the figures</summary>

- The last weigh-in of each day supplies that day’s weight. It may have been taken after a flight.
- Food averages include confirmed zero-food days. They exclude missing days and days with unweighed portions.
- Days with multiple kills count once toward the average weight on days with catches.
- A day without a recorded catch could be a rest day or an unsuccessful outing. Talon therefore reports catch counts without estimating a hunting success rate.

</details>

## Running locally

Talon uses **React Native**, **TypeScript**, **Expo**, **React Navigation** and **SQLite**. Daily records live on the device, so logging works without a network connection.

For development, install Node.js with npm and Git. Use a compatible version of Expo Go on an Android phone.

```sh
git clone https://github.com/kencakes/talon.git
cd talon
npm ci
npx expo start
```

Open Expo Go and scan the QR code from the terminal.

<details>
<summary>Windows PowerShell</summary>

If PowerShell blocks npm scripts, run the command wrappers from the project folder.

```powershell
npm.cmd ci
npx.cmd expo start
```

</details>

### Build an Android APK

The release check configures the Android package and the `talon-apk` profile, checks dependency versions and TypeScript, and runs a production bundle. Review the changes to `app.json` and `eas.json` before building.

```sh
node scripts/talon-check.cjs
git diff -- app.json eas.json
```

Keep personal backups outside the project folder. The following commands sign in to Expo and upload the project to EAS Build. On a first build, follow the prompts to link the project and configure signing.

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile talon-apk
```

Open the completed build link on Android to download and install the APK.

## Backups and privacy

**Use a JSON backup to move your journal between devices or from Expo Go to the standalone app.** The PDF is for reading and sharing.

1. Open **Settings → Backups and restore → Export backup**.
2. Keep a private copy outside the phone. The file is unencrypted and includes photos, notes and bird identification numbers.
3. In the new installation, choose the backup file and check the bird names and record counts.
4. Confirm the restore only when you’re ready to replace the destination journal. Restart Talon and verify the photos and entries before removing the old installation.

---

<p align="center">Made by <a href="https://github.com/kencakes">@kencakes</a> for Jef &amp; Marcel.</p>
