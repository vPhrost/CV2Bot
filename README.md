# Bleach CC Discord Bot

Interactive Discord bot for your Roblox Bleach CC community while the game is closed/in development.

## Features

- `/testbuild` opens an interactive build editor.
  - Race dropdown
  - Clan dropdown filtered by race
  - Main Trait dropdown
  - Edit stats modal
  - Add Active modifier dropdowns
  - Add Passive modifier dropdowns
  - Remove modifier dropdown
  - Spirit Load validation, max 25 by default
  - Finish/Share playercard
- `/gamestatus` shows the current game status.
- `/setgamestatus` updates status for admins or configured status manager roles.
- `/modifiers` lists available modifiers by type/category.

## Setup

1. Install Node.js 18+.
2. Open this folder in a terminal.
3. Run:

```bash
npm install
```

4. Copy `.env.example` to `.env` and fill in:

```env
DISCORD_TOKEN=your_bot_token
CLIENT_ID=your_application_client_id
GUILD_ID=optional_test_server_id
```

`GUILD_ID` is recommended while developing because slash commands update quickly.

5. Start the bot:

```bash
npm start
```

## Add more dropdown options

Edit:

```text
src/config/gameConfig.js
```

### Add races

Add to `races`:

```js
{ id: "arrancar", label: "Arrancar", emoji: "🦴", color: 0xffffff }
```

Then add clans:

```js
clansByRace: {
  arrancar: [
    { id: "grimmjow", label: "Grimmjow", bonus: "+Aggression" }
  ]
}
```

### Add main traits

Add to `mainTraits`:

```js
{ id: "new_trait", label: "New Trait", description: "Trait description here." }
```

### Add modifiers

Add to `modifiers`:

```js
{
  id: "new_modifier",
  label: "New Modifier",
  type: "Active", // Active or Passive
  category: "Kido", // Kido, Quincy, Kenjutsu, Spirit, Defense, etc.
  spiritCost: 4,
  damageType: "Reiatsu",
  description: "Short description here."
}
```

Dropdown menus can only show 25 options at once, so the bot splits modifiers by type and category.

## Change Spirit limit

Edit:

```js
maxSpirit: 25
```

inside `src/config/gameConfig.js`.

## Status manager roles

Put Discord role IDs here:

```js
statusManagerRoleIds: ["ROLE_ID_HERE"]
```

Admins can always use `/setgamestatus`.

## Notes

- Build sessions are stored in memory. If the bot restarts, users should run `/testbuild` again.
- Game status is saved in `src/data/status.json`.
- This is designed as a clean MVP that you can expand later with `/buildsave`, `/buildload`, `/roll`, and `/dailychallenge`.
