# Galactic Cluck 3D

A 3D Chicken Invaders arcade game written in the **Blood** programming language, compiled to freestanding WebAssembly (`wasm32-unknown-unknown`), and rendered with WebGL2 + Web Audio.

## Local Development (inside `.venv`)

```powershell
. f:\blood-language\.venv\Scripts\Activate.ps1
cd f:\blood-language\chicken-invaders-3d

blood check
blood lint
blood test --engine vm
blood build chicken_invaders_3d.root --cdylib --target wasm32-unknown-unknown -o dist/game.wasm

python play.py
```

## Deploy to GitHub Pages (Free)

1. Create a new **public** repository on GitHub (empty, no README/gitignore).
2. Push this repo:
   ```powershell
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**:
   - Under **Build and deployment → Source**, select **GitHub Actions**.
4. The workflow in `.github/workflows/pages.yml` automatically deploys `dist/` to `https://<YOUR_USERNAME>.github.io/<YOUR_REPO>/`.
