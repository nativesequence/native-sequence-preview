# Drop-In 3D Mascot Asset (`mascot.glb`)

Drop your sculpted `.glb` mascot at `/public/models/mascot.glb`.

`<SequenceMascot modelUrl="/models/mascot.glb" />` automatically detects the file at runtime, loads it via `useGLTF`, binds our custom GLSL shaders by mesh name, and drives any bones named `tendril*`, `antenna*`, or `crown*` with damped spring physics:

- `Body_Plush` → Custom velvet/fuzz plush fur shader (`shaders/plushVelvet.glsl`)
- `Visor_Screen` → Live interactive LED dot-matrix visor (`shaders/ledVisor.glsl`)
- `Tendrils_Glass` → Iridescent volumetric cosmic nebula glass (`shaders/cosmicGlass.glsl`, with plush-to-glass root blend)
- `Belly_Orb` → Swirling cosmic nebula core (`shaders/cosmicGlass.glsl`)
- `Nodules_Glass` → Matching iridescent glass limb & back nodules (`shaders/cosmicGlass.glsl`)

When `/public/models/mascot.glb` is absent, the high-craft procedural 3D mascot renders automatically with identical physics and shaders.
