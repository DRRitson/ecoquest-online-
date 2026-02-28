
# EcoQuest: Digital Edition (Local HTML)

This is a lightweight, offline, browser-based version of **EcoQuest** designed for classroom play. Open `index.html` to run it—no installs required.

## Files
- `index.html` – main app UI
- `style.css` – visuals
- `app.js` – game logic

## Quick Start
1. Double‑click `index.html` (Chrome/Edge/Firefox).
2. Click **New Organism** to add your species (or import a CSV with columns: `name,level,habitat,niche`).
3. Use **Draw Event** each round and apply effects on the board.
4. Click **End Round** to auto‑score trophic links, balanced communities, and surviving populations.

## Notes
- Habitats: Forest; Prairie/Grassland; Pond/Wetland; Desert; Tundra; Coastal/Estuary.
- Event deck mirrors the classroom cards you provided.
- State is saved to your browser `localStorage`.

## CSV Example
```
name,level,habitat,niche
Grass,producer,Prairie/Grassland,Needs sunlight and water
Rabbit,herbivore,Prairie/Grassland,Requires grass availability
Hawk,carnivore,Forest,Preys on small mammals
Fungi,decomposer,Forest,Feeds on dead organic matter
```

## Attribution
This digital adaptation implements the **EcoQuest** rules, board structure, and event cards from your materials for educational, non‑commercial use.
