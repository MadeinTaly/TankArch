# TankArch

**Work in progress.** Build your aquarium in 3D, then keep it in full screen.

**[Open it in the browser](https://madeintaly.github.io/TankArch/)**

- 25 kinds of fish, corals, rocks, wood and plants. Touch a thing to add it, drag it to place it: everything is saved as you go
- as many tanks as you like, each with its picture; reef, Amazon, planted and goldfish to start from, or a surprise; terrariums are ready made for now
- a link carries a tank to someone else
- full screen, seen from in the water or from in front of the tank. Touch a fish and it darts away, touch the surface and food falls, pinch to come closer
- light that follows the hour, and a different tank every day if you want

**Android**: the [app](https://github.com/MadeinTaly/TankArch/releases) has the same editor and sets the tank as an **animated wallpaper** that answers to touch. Experimental. It asks for no permissions and stops drawing
while the wallpaper is covered.

**Windows**: `TankArch.scr` is one file with editor and **screensaver**. Experimental. Open it, build a tank, then Show, Set as screensaver. It needs the WebView2 Runtime, already in Windows 11. To build it:
`npm run build && dotnet build -c Release windows`, the result is `windows/bin/TankArch.scr`.

The 3D scene is that of [Heliarch](https://github.com/MadeinTaly/Heliarch), the open source aquarium light controller, which can show
the same tank under the real light of your lamp. To build it: `npm install && npm run build`, the result is in `dist`.

Copyright © 2026 MadeinTaly, [AGPL-3.0](LICENSE). Third-party material: see the
[NOTICE](https://github.com/MadeinTaly/Heliarch/blob/main/NOTICE) of Heliarch. The Windows file carries the
WebView2 libraries of Microsoft, with their license inside.
