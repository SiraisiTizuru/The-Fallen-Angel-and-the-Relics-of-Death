# 怪物概念图生成提示词

使用 Codex 内置 imagegen 生成十张概念图板和小怪四视图。礼拜堂的两张图板另做局部构图修订。

## 01 余烬徘徊者四视图

图一取雾泥荒地概念图的 01 号。图二至四用实际游戏角色鹤允的南向、西向和西北向待机贴图作为画风和镜头参考。使用内置 imagegen 输出透明 PNG。

```text
Use case: stylized-concept. Create one landscape four-view sprite design sheet for an original minor melee enemy, Ember Stalker (余烬徘徊者), for the same game as the attached player sprite. Image 1 is creature-design reference for ONLY the top-left creature numbered 01, with a bowed hood, burnt wicker creel, asymmetrical long arm, short hunched body and amber ribs. Images 2 through 4 are the actual in-game sprite STYLE and camera references, representing the same player seen front, side and rear 3/4. Do not draw the player. Translate creature 01 into precisely the same hand-drawn anime/chibi HD-2D sprite aesthetic: compact body proportions, soft dark brown instead of black linework, clean dark line and shape hierarchy, mostly flat painted colors with 2-3 value groups, soft restrained shading, fairly desaturated, illustrated rather than photoreal or 3D render, no noisy fibers or phototexture, pronounced readable outer silhouette. Should look like a basic repeatable mob next to the player, about 65–70% of standing player sprite height in the game, not a tall boss. This sheet shows it by itself.

Dress and shape: one medium-sized round charcoal willow creel snug and high between shoulders, only a few bold weave strokes, paired thick straps ending at the waist at the sides; oversized drooping mud-gray hood with a heavy folded brim, recessed shadowed face and two very subdued gray eyes, ragged smoky gray-brown coat with a muted cool gray midtone to stay legible on dark mossy mud, blocky wrapped boots. Its ANATOMICAL RIGHT arm (left side to viewer in front view) is unusually long, hangs low to just above ground, covered by short ragged sleeve and gray cloth wrapping. Its anatomical left arm bends to hold left basket strap at chest. Exactly two legs and two arms. Three slim local amber rib slits in chest, with no bloom. Amber shows only where the chest is visible. Feet in one consistent hunkered idle pose. Do not mirror the two profiles: the arm and strap grip must change from near to far according to the viewing angle.

Strict 1-by-4 layout, four equally spaced full-body isolated cutouts with aligned ground contact and a single consistent scale, plenty of transparent margin, subjects never touching gutters or boundaries. From left to right: 1 true front facing the viewer, 2 left-facing profile with nose on screen left and the shorter bent strap arm as near arm, 3 true back facing straight away from viewer with basket centered over shoulders and anatomically long arm appearing on screen right, 4 right-facing profile with nose on screen right and the long hanging arm as near arm. Orthographic image with identical mild downward pitch as references (approximately 25–30 degrees, visible hood and creel tops), same pose and lighting under rotation. No diagonal yaw, no portrait crop. True transparent alpha, no painted backgrounds, no floor shadows, print grid, labels, title, or watermarks. Just the four sprites, to be used as a gameplay-style art reference.
```

## 02 翻舟螯四视图

图一取雾泥荒地概念图的 02 号，图二取余烬徘徊者四视图，图三取鹤允的南向待机贴图。第二次使用首稿修订右侧桨螯转轴和留白。

```text
Create a transparent four-view game sprite design sheet for Skiff Claw (翻舟螯), a small basic melee enemy. Image 1 is the design reference: use ONLY the top-right creature 02, the skiff crab; ignore the other three. Image 2 is the exact matching in-game sprite style, framing and layout reference, do not draw the humanoid. Image 3 is the existing playable character rendering style. Hand-drawn HD-2D anime RPG sprite, rounded compact proportions, warm dark brown outlines, large muted color shapes and two or three simple levels of soft opaque shading, very sparse texture. Comparable line strength to image 2. Keep its silhouette wide and low like a crab, roughly half the player height when placed in-game. Materials simplified for a small size: charcoal brown plank housing, two broad streaks of faded river teal paint, three light muted tan rope bindings visible on the near side; no glow.

The entire carapace is a single upside-down short river skiff with a pointed front bow and visibly flat blunt rear transom. Three short angular walking legs on each side, six walking legs total, distinguishable where not occluded naturally; feet and belly close to the ground. One additional short grabbing limb carries a single oversized broad flat broken wooden paddle blade like a giant claw. It is ALWAYS on the creature's anatomical RIGHT. The creature's left side has only the three walking legs, no extra pincer. Blade chipped on leading tip, mounted on a simple tan rope hinge, carried low and diagonally forward in the same idle stance in all views. The front bow has a tiny recessed dark gap underneath. The stern has a flat transom with two broad boards. No humanoid or animal face painted on the hull. Each view depicts the exact same object seen under rotation, consistent color, feet, planks, paint line, rope and relative height. Preserve the asymmetry.

Exact layout: one horizontal row with four equal cells and transparent gaps between them, landscape approximately 3:1. Left to right: (1) true front with bow aimed toward viewer and the large paddle on SCREEN LEFT; (2) true side view facing screen left, with the OTHER side closest to camera, so the far-side paddle is partly hidden by the hull and only its tip extends beyond the bow if visible; (3) true back with the flat stern aimed at viewer and the paddle on SCREEN RIGHT on the far side, visible only where it protrudes; (4) true side view facing screen right, with the paddle side closest to camera and full blade clearly visible in front. Identical orthographic camera looking down around 25–30 degrees in every cell, no 3/4 yaw. Align all views to same scale and baseline. Plenty of air around every leg and paddle, fit within its quarter. True transparency with clean edges, no floor shadow, no backdrop, no border, no labels or text.
```

### 02 四视图构图与关节修订

```text
Edit this existing transparent four-view sprite sheet for the same small skiff crab. Make two precise production corrections. (1) In the fourth cell only (the right-facing side view), give the large chipped paddle its own smaller hinged socket mounted a little forward under the pointed bow, so the blade no longer looks like a replacement for the front walking leg. Show three separate short pointed NEAR walking legs touching the ground behind that separate hinged socket. The leading walking foot can peek under the paddle root, identifiable as its own smaller foot; the two rear feet stay. The far feet remain naturally occluded. Keep this the creature's single oversized paddle, no second pincer. (2) Scale down all four existing sprites evenly about 10–12 percent per cell around their centers on the same aligned feet baseline, creating generous transparent margins at both sides of every quarter including the image borders. Same transparent wide canvas and unchanged front, left-facing profile, rear, right-facing profile ordering. Preserve exactly the dark brown clean hand-drawn linework, simple gray-brown wooden panels and muted teal stripe, tan rope sockets, the positions and anatomy of the first three views, current style and viewing angle, and distinct pointy bow versus broad horizontal stern. No text, no floor shadows, no backdrop.
```


## 01–04 雾泥荒地

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: wet teal peat, soot-black wood and small touches of amber.
Top left, ID 01: Short hunched two-legged former ferryman, bent shoulders under a scorched wicker fishing creel, one dragging forearm and a small amber ember visible between the ribs, coat the color of wet mud.
Top right, ID 02: Very low broad six-legged crab made of the overturned hull of a dark river skiff, one giant curved oar blade for a claw, wet ropes at the leg joints.
Bottom left, ID 03: Long slender eel-bodied marsh predator with four splayed legs, a reed shuttle-shaped ivory skull and folded dorsal fins, turquoise waterlogged skin.
Bottom right, ID 04: Very tall skinny asymmetric stilt walker on two reed-bundle legs, gaunt torso wrapped in sailcloth, an elbow-mounted terracotta whistle and a bent straw hood.
```

## 05–08 雾泥荒地

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: wet teal peat, soot-black wood and small touches of amber.
Top left, ID 05: Winged crow creature with uneven broad sailcloth wings and a birdcage neck, tall hooked head, one small smoldering amber bead inside the cage.
Top right, ID 06: Almost spherical tumbling creature formed from a swollen patched ash sack, three curled legs cupping its sides and a copper-clamped seam in front.
Bottom left, ID 07: Elite, distinct heavy one-kneed ferryman hulk, with a broken twin-ended oar spanning horizontally beyond both shoulders, waterlogged timber shoulder braces and hemp belts.
Bottom right, ID 08: Boss, massive triangular mud-coated ray with six long mooring-post legs visibly supporting it, crescent underjaw made of overlapping boat planks, two narrow amber throat slits.
```

## 09–12 沉碑园

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: moss-gray limestone, desaturated burgundy clay and wax ivory.
Top left, ID 09: Small crouched quadruped carrying a single leaning square slate headstone that dominates its profile; thin bare roots form all four limbs, with pale lichen on their tips.
Top right, ID 10: Low segmented tomb insect with a stepped row of small rectangular graves as carapace, reverse-jointed insect legs made of pale flint, roof-shaped head plate.
Bottom left, ID 11: Floating long narrow red-clay ribbon creature coiling vertically, ivory memorial tablets clipped along both sides, veiled face at the top and a pointed trailing end.
Bottom right, ID 12: Lopsided wiry gravedigger construct with one enlarged windlass arm, off-white rope wound from one shoulder around the torso and trailing behind, deeply hooded stone face.
```

## 13–16 沉碑园

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: moss-gray limestone, desaturated burgundy clay and wax ivory.
Top left, ID 13: Barrel-shaped slate mole with a wedge face and two enormous short spade-like digging forelimbs, chalk chips along its back, stumpy hindquarters.
Top right, ID 14: Hand-sized, upright ivory wax creature with three stilt feet and a high crooked stalk carrying one amber wick, red clay visible through a split chest.
Bottom left, ID 15: Elite, broad overturned stone palanquin walking on four long jointed boundary stones, two cracked relief faces under the canopy, open space below the body.
Bottom right, ID 16: Boss, very tall cliff-like hexapod with a central upright burial stele torso and crown of five fanned slate slabs, distant tiny censers suspended beneath the slabs with red cords, heavy funerary stonework.
```

## 17–20 断钟礼拜堂与墓窖

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: blackened bronze, off-white candle wax and desaturated wine-colored cloth.
Top left, ID 17: Narrow robed figure with a small faceless metal cylinder for a head, and an enormous broken bell clapper attached off-center to one elbow.
Top right, ID 18: Low fan-shaped creature with squat insect-like legs and four uneven organ pipes rising diagonally from its back, dark brass verdigris and plugs of candle wax.
Bottom left, ID 19: A reed-thin upright figure in a stitched burgundy robe, tall choir lectern fused along one forearm, blank white porcelain oval face and narrow white throat seam.
Bottom right, ID 20: Airborne kite-like stingray formed of three overlapping lobes of aged stained glass set in lead, clearly pointed silhouette, trailing chain tail, muted purple and blue shards.
```

## 21–24 断钟礼拜堂与墓窖

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: blackened bronze, off-white candle wax and desaturated wine-colored cloth.
Top left, ID 21: Slow blunt L-shaped walker, two vertical black wooden coffins offset on its back, one rectangular forearm paved with copper burial plaques and stiff short legs.
Top right, ID 22: Small squat white-wax crab with dark bronze candle cups as its claws, asymmetrical wax accumulation and tiny amber glowing beads at the tips.
Bottom left, ID 23: Elite, asymmetrical tall brute carrying a single cracked octagonal bell in a high yoke over one shoulder, narrow linen mask under the yoke and broad armored feet.
Bottom right, ID 24: Boss, enormous separated skeletal assembly with a broken bronze bell chest suspended inside two immense curved buttress arms, a small off-center white wax skull, broken clapper visible below the chest.
```

## 25–28 寒井村与井下空腔

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: blue slate, wet black wood, hemp fiber and pale water turquoise.
Top left, ID 25: Stocky forward-pitched wooden ram creature, two wide human-like legs and a barrel-hoop shoulder yoke in a wide U; no eyes, pitch-black soaked stave wood.
Top right, ID 26: Tall backward-leaning lanky well spirit in a slate hood, diagonal silver silhouettes of long tapered window latches on its back and a half window shutter on one forearm.
Bottom left, ID 27: Solid broad low humanoid with a broken three-post fence gate as a crenellated rectangular chest shield, inward buckled legs and pale wet hemp binding only on one knee.
Bottom right, ID 28: Thin S-shaped suspended hemp-rope creature holding its large pear-shaped hollow iron pulley upright like a head, five tiny knotted feelers near the bottom, dangling a single drop of teal water.
```

## 29–32 寒井村与井下空腔

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: blue slate, wet black wood, hemp fiber and pale water turquoise.
Top left, ID 29: Low four-legged frog-shaped spirit made of dark slate and still water, the body has one large mirrorlike flat back, thin turquoise line on each bent leg.
Top right, ID 30: Damp wooden mill-wheel creature, completely round open waterwheel with widely spaced spokes, pale webbed limbs inside the wheel that reach out as it uncoils.
Bottom left, ID 31: Elite, tall one-sided silhouette with long slick shingle shawl covering its body, asymmetric long drawbar sticking from one shoulder and a visibly hollow bucket beneath it.
Bottom right, ID 32: Boss, large spectral sinkhole creature whose main body is three separated elliptical slate well rings on different heights, suspended concentrically with an empty center, small strands of water hanging from each ring.
```

## 33–36 死亡圣器后续章节

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: charcoal obsidian, antique silver foil and accents of dusty violet.
Top left, ID 33: Lean tall humanoid with exactly one broken wing shaped like a folded obsidian wedge behind one shoulder, thin dull silver mask and one violet glowing joint.
Top right, ID 34: Angular four-legged hound with mismatched leg lengths, distinctive long silver caliper jaws, and a pale measuring spine running down its obsidian back.
Bottom left, ID 35: Five-pointed squat star-shaped arthropod shedding dull silver foil plates, central hinged lead seal and no obvious head, low to the ground.
Bottom right, ID 36: Flying spiral creature with hooked angular kite wings made of three broad silver-foiled pages, a broken obsidian binding along its back, narrow pale violet edge glow.
```

## 37–40 死亡圣器后续章节

```text
Use case: stylized-concept. Create ONE polished original creature-design lineup sheet for an independent dark medieval-folklore HD-2D action RPG. Four original creatures, readable exaggerated silhouettes and believable weathered textures. Wide landscape concept sheet, strict equal 2 by 2 grid: one separate full-body subject per quadrant in row-major order, safely inside its own quadrant, generous neutral warm mid-gray studio background/gutters, soft short contact shadows, no scene and no decorative objects. Front three-quarter view from slightly elevated game camera, consistent warm soft key from upper left. Sophisticated painterly realistic game visual development, opaque materials, luminous accents sparingly. Each subject clearly isolated, no cropping or overlap. Add only its two-digit ID in small high-contrast dark ink at the upper left of its own quadrant, no other text. Retain visually exact differences between the four bodies.
Shared palette: charcoal obsidian, antique silver foil and accents of dusty violet.
Top left, ID 37: Heavy upright ambulatory reliquary with a dramatically empty rectangular core, four bent obsidian legs and an unoccupied inward-facing silver hook in the open cavity.
Top right, ID 38: Bent asymmetric six-limbed creature lugging a thin silver sundial disk like a vertical wheel behind its back, one long diagonal gnomon visible above it.
Bottom left, ID 39: Elite tall slender hollow body with doubled knees and two enormously long raised arms physically carrying a suspended fluted upside-down crown above the head gap, matte-black joints.
Bottom right, ID 40: Boss composed of three staggered enormous folding obsidian panels shaped like a broken triptych with one white silver-foil humanlike face at the central hinge and a subtle violet seam, mostly hollow under the elevated torso.
```

## 局部构图修订

### 17–20 构图修订

```text
Edit this existing image, preserving its four exact original creature designs, grayscale-beige background, character poses, material, shadows, lighting and palette, image proportions, and exact numbers in their existing top-left corners. Fix the tight framing of 18's tallest organ pipe at the upper image border. In only that creature's quadrant, scale the existing subject and shadow to 85% in place and recenter them so every part is visible and there is at least 30 pixels of plain taupe margin above it. Extend the existing background seamlessly. Leave the other three quadrants identical.
```

### 21–24 构图修订

```text
Edit this existing image, preserving its four exact original creature designs, grayscale-beige background, character poses, material, shadows, lighting and palette, image proportions, and exact numbers in their existing top-left corners. Fix the tight framing of 21's tallest coffin at the upper image border. In only that creature's quadrant, scale the existing subject and shadow to 85% in place and recenter them so every part is visible and there is at least 30 pixels of plain taupe margin above it. Extend the existing background seamlessly. Leave the other three quadrants identical.
```
