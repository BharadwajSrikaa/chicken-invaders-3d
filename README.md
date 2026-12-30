# Galactic Cluck 3D

**Play live:** **[https://bharadwajsrikaa.github.io/chicken-invaders-3d/](https://bharadwajsrikaa.github.io/chicken-invaders-3d/)**

A 3D Chicken Invaders arcade shooter written in the **[Blood](https://github.com/anomalyco/blood)** programming language, compiled to freestanding WebAssembly (`wasm32-unknown-unknown`), and rendered with WebGL2 & Web Audio. *(Completely vibe coded!)*

## Features

- **100% Blood 3D Engine (`game.wasm`)**: Procedural 3D meshes (19 models with vertex normals & colors), `Mat4` transforms, wave/formation AI, projectile physics, collision detection, particles, and audio triggers—all running allocation-free per frame in WebAssembly.
- **4 Upgradeable Weapons (Levels 1–5) + Overheat**:
  - **Ion Blaster** (Cyan)
  - **Plasma Spread** (Electric Violet)
  - **Neutron Gatling** (Gold)
  - **Hyper Laser** (Emerald)
- **Escalating 6-Wave Loop**:
  1. Classic Flock Grid
  2. Armored V-Phalanx
  3. Asteroid Meteor Storm
  4. Cyber Squadron
  5. **2-Phase Cyber Rooster Boss** (enters Rage Phase below 50% HP with splitting Mega-Eggs + slow-motion defeat explosion)
  6. **Bonus Drumstick Rain** (10-second loot storm)
- **Tactical Perks & Mechanics**:
  - **5 Health + Level-Clear Recovery**: Start with 5 Health (max 5); recover **+1 Health** after clearing any wave where you took damage.
  - **Near-Miss Egg Graze**: Skim past crimson eggs without getting hit for `+50 × combo` and instant gun cooling.
  - **3D Perk Magnet**: Pulls all drumsticks and weapon boxes from across the arena for 10 seconds.
  - **Nova Shockwave**: Clears all enemy projectiles and blasts the swarm.
  - **Floating 3D Arcade Popups**, **Dynamic Web Audio Music & SFX**, **Saved Top-5 Local Leaderboard & Pilot Ranks**, and **Laptop Saver Mode** (`Q`).

## Controls

| Action | Key / Input |
|---|---|
| Move | **Mouse / Trackpad** or **WASD / Arrow Keys** |
| Fire | **Left Click / Space** (or **`F`** for Auto-Fire) |
| Nova Shockwave | **Right Click / Shift / E / B** |
| Pause | **`P`** or **`Esc`** |
| Instructions & Rules | **`H`** (or **Rules** button) |
| Laptop Saver Quality | **`Q`** |
| Mute SFX / Music | **`M`** (SFX) / **`N`** (BGM) |

## Repository Layout

```text
chicken-invaders-3d/
├── package.blood                 # Blood package manifest
├── lib.blood                     # WebAssembly @export C-ABI entrypoints
├── math3d.blood                  # Vec3, Mat4, instance packing, PRNG
├── meshes.blood                  # 19 procedural 3D triangle meshes
├── game.blood                    # Simulation, waves, boss AI, collisions, popups
├── game_tests.blood              # Blood VM unit tests
├── play.py                       # Local static server with .wasm MIME types
├── dist/
│   ├── index.html                # HUD, overlays, and Pilot Field Manual
│   ├── main.js                   # WebGL2 instanced renderer + Web Audio synth
│   └── game.wasm                 # Compiled Blood wasm32-unknown-unknown binary
└── .github/workflows/pages.yml   # GitHub Pages deployment workflow
```

## Build & Run Locally

Requires [Blood](https://github.com/anomalyco/blood) (`0.0.28+`) with `clang` and `wasm-ld` configured in your environment:

```powershell
blood check
blood lint
blood test --engine vm
blood build chicken_invaders_3d.root --cdylib --target wasm32-unknown-unknown -o dist/game.wasm

python play.py
```

## Deployment

Deployed automatically to GitHub Pages from `dist/` via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) on every push to `main`.
