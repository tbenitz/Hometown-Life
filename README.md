# HOMETOWN — A Life Unfolding

Willow Creek opens on a Saturday evening. The Meadowlarks are on the outdoor stage at Founders Park. The Copper Fox hosts the late set. Click a member of the audience to see where they live and work or to follow them home.

## Play

[Open index.html on GitHub](https://github.com/tbenitz/Hometown-Life/blob/main/index.html), choose **Download raw file**, and open the downloaded file in Chrome. The renderer, fonts, models, UI and simulation are embedded. The game runs without an account, backend, API key or external asset requests.

The same file is the entry point for static hosting. To host on GitHub Pages, select the root of the main branch as the publishing source. No build workflow is required. Local files and hosted pages use separate browser storage. Export a save before moving between them.

## First things to try

- Select the **Willow Creek** name in the upper left to change modes. The initial town has 500 persistent residents. **Live a Life** creates a child, teen, adult or retiree, or lets you play an existing resident. **Generational Mode** lets you pass control to relatives. **Community Builder** opens the budget and project queue.
- Select **Events** to find outdoor concerts, open mic nights, sports, holiday gatherings and the farmers’ market. The two bars admit residents aged 21 and above. Enable sound in the top right for synthesized music and sirens.
- Select **Dispatch → Start a scenario → House fire**. Watch the vehicles travel, follow individual units, and check the incident log for treatment, hospital arrival and crew availability. A second simultaneous call may need county help. Scenarios have lasting consequences in the current town.
- Try **Traffic stop** to see an officer issue a citation. In a personal life, **Phone → Banking** shows fines and transactions. Drivers can also be stopped while speeding or running a red light. The posted limit in the simulation is 30 mph.
- Use **Phone** for contacts, dating, messages, jobs, education, vehicles, housing and businesses. Build trust before asking for a date. Continue seeing your partner to build affection before making a commitment.
- Use the clock to pause or accelerate time. At 1× a second advances a minute. The real-time setting follows wall-clock seconds while the game is visible. Longer jumps run daily settlements on a dedicated worker. The **Gazette** and individual timelines keep records of significant changes.

## Controls

| Control | Action |
| --- | --- |
| Drag or scroll | Pan or zoom the observer camera |
| Right-drag, Shift-drag, Q or E | Orbit the view |
| Click a resident, building or map pin | Inspect and interact |
| W A S D or arrows | Move the camera or control your followed character |
| F | Enter or park an owned vehicle |
| Space | Pause or brake when driving |
| C | Switch first-person and third-person views |
| P or M | Phone or map |
| H | Hide controls and start a cinematic orbit |
| Escape | Leave cinematic mode, close a panel or reset the camera |

## Saving and performance

Four town slots use IndexedDB, with OPFS as an alternative when IndexedDB cannot open. Autosaving runs every 30 seconds while the game is active and on page hide where browser storage permits. Use **Settings → Saves & new town → Save now** before closing. Export JSON for a portable backup. Import creates a separate town in an empty slot.

For an 8 GB Chromebook, start with 100, 250 or 500 residents. Try **Eco** graphics to lower resolution and disable shadows and detailed leaf clusters. Population options extend through 1,000, 2,500 and 5,000. The two largest settings are experimental, share more housing, and can be slow when jumping years. Population is independent of the number of animated people drawn nearby.

## Scope of this build

This is a playable first version. It uses an original stylized 3D town with procedural architecture, articulated characters and reusable vehicle meshes. It supports WebGPU where available, with a WebGL 2 path. The town uses shared textures, instancing, neighborhood detail levels, adaptive resolution and distance-based visibility. The street network has a fixed footprint. The seed varies households, lots and starting conditions.

The simulation includes 161 job titles, wages, qualifications, trips, skills, businesses and household expenses. Work is represented by shifts, activities and economic changes. Most indoor activities and furnishings are records attached to buildings. There are no walk-through furnished interiors or unique interactive work scenes for each profession. Personalities, relationships, care, health and aging use simplified fictional rules. A town budget receives regional grants and businesses have outside customers. This is an open economy.

Emergency calls can occur naturally or be started explicitly. Movement uses a lane graph, traffic signals and simplified vehicle spacing and damage. It does not simulate a full driving physics engine, all transit modes or detailed rescues. Long time jumps summarize commuting and use daily event rates. Individual memories and the newspaper retain bounded histories. The graphics do not implement photorealistic people, full volumetric lighting or detailed seasonal snow physics.

## Development

Use Node.js 22 or newer. Run `npm ci`, then `npm test` and `npm run build`. The build bundles the worker and embeds all runtime resources in the root HTML file. Source files are under `src/`. The compressed vehicle geometries are under `assets/`.

The automated tests cover all six population settings, event attendance and bar access, concurrent emergency responses, citations, recovery, payroll, family succession, town development and a save/reload across accelerated aging. Accelerated birthdays differ from a full century of calendar-day simulation.

Vehicle meshes use the [Kenney Car Kit](https://kenney.nl/assets/car-kit), converted from glTF with sampled vertex colors. The runtime includes Three.js, Lucide, DM Sans and Fraunces. See [third-party notices](THIRD_PARTY_NOTICES.txt).
