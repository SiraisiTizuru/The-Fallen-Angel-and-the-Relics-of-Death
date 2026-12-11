# 怪物十六向移动图生成提示词

使用 Codex 内置 imagegen 补绘 22.5° 中间朝向。第一张参考图为同一怪物的八向移动图集，第二张为鹤允十六向中的八个中间朝向与帧序。通过校对的画面与原帧共同打包。

## 01 余烬徘徊者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Hood opening and three amber ribs on the front, wicker basket on the back, long wrapped anatomical right arm low.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 02 翻舟螯

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Pointed ship bow is the nose, flat planked transom is the stern. One enormous paddle claw fixed on anatomical right. Preserve consistent stern visibility and pointed-bow heading.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 03 沼梭虫

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Long ivory skull is the unmistakable front nose, tail opposite. It must be to the RIGHT on near-right profile rows 2 and 3 and to the LEFT on near-left profile rows 6 and 7.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 04 芦哨客

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Bowed straw hood front, use footstep heading, keep elbow clay whistle and reed legs.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 05 熄灯鸦

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Bird beak is the front with pale ember cage below. Wing sweep preserved including opposite heights through the flap cycle.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 06 灰袋滚兽

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Orange metal clasps are on its front: at right outer silhouette in rows 2–3 if visible, at left outer silhouette in rows 6–7. Near-rear rows hide them.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 07 逆桨渡工

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Dark opening under hood and bent knee establish the front; keep transverse oar and same biped gait.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 08 吞舟泥母

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Amber eye-and-mouth gap is on its front and appears forward at right on row 2 and left on row 7. Rear rows show the legs with backs of posts and taper of shell.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 09 碑背孑

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Front is engraved face of headstone; back blank. Four root feet march under stone.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 10 碑匣虫

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Pointed roof plate is head, receding grave-box carapace on its back. Roof plate leads RIGHT in rows 2–3, LEFT in rows 6–7.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 11 悬牌录

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Veil opening and face lead front, plain fabric back follows. Float and curl, no feet.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 12 墓绳匠

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Hood opening is forward. Winch stays on its own arm, same trailing rope movement.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 13 穴鼹石

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Pointed muzzle and large digging paws mark front; snout must point RIGHT on rows 2–3 and LEFT on rows 6–7.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 14 鸣烛胎

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: The two eye holes and red chest split mark front, bare cream wax back. Keep three pointed legs and bending amber wick.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 15 倒碑轿

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Two relief faces under eaves are at the front. Rotation shifts that feature toward the appropriate side. Four opposing walking stone feet.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 16 立碑人

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Engraved upright memorial is at front, curved stone fan at back. Distinguish front and rear foreshortenings, six stepping feet.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 17 哑舌执铃

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Narrow cylindrical mask has front groove; clapper permanently attached to one elbow.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 18 风琴螨

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Insect mouth and leading feet mark the front, brass pipes pivot with the body, front opening vs grille at rear.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 19 缝歌修士

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: White oval porcelain mask is front, and tall lectern stays fixed to same arm. Step and hem swing.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 20 彩窗鳐

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Pointed glass lobes lead and linked chain tail trails away. Same flap timing as existing cycle.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 21 叠棺卒

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Masked hood and leading toes establish front, both coffins remain attached to rear. Plaque arm remains on its side.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 22 烛泪蟹

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Candle cup claw pair marks front. The claws extend RIGHT in rows 2–3 and LEFT in rows 6–7. No rear claws are added.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 23 提钟执事

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Linen mask is front, maroon hood drapes at back, single asymmetric bell fixed to yoke, same walking poses.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 24 无声钟骸

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Broken face of bell and small bone face are at front. Huge gothic arms step alternately, chamber remains suspended.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 25 冲锋者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Tapered head and U-barrel hoops mark front, heel position distinguishes rear. Two alternating legs.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 26 投矛者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Open pointed hood, toes mark front; diagonally pointing tips on back. Shutter stays on its anatomical left forearm.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 27 守栏者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: The fence gate shield is the FRONT, bare shoulders at back. In screen right-facing near profiles the fence is at the RIGHT edge, in left-facing the LEFT edge. Preserve bandaged knee.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 28 井绳指

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Pulley open front and plain iron rear plate. Wave the S-shaped rope, no artificial two-foot walk.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 29 倒影蛙

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Eyes are front, stone hocks at rear. Keep the hop lift and landing phase and reflecting water on its back.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 30 水轮蜷

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Webbed hands reach in movement direction: right in rows 2–3, left in 6–7. Keep one thin wheel; broad front and rear face, foreshortened from side.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 31 汲影婆

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Pale visor front, trailing cloak rear and original barrel/bucket offset on same shoulder. Do not mirror asymmetry.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 32 井底回声

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Three transparent-centered stone rings share one swiveling orientation. Keep position of moss pattern and preserve physically continuous hover through four phases.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 33 折翼侍从

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Silver narrow mask front; a single wedge wing stays on its anatomical shoulder in every row.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 34 量骨犬

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Caliper jaws define heading: right on rows 2–3 and left on rows 6–7. Preserve silver measuring strip and existing trotting.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 35 铅封蜕

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: The panel with lead seal is front, leave rear unadorned and preserve the five-pointed shell and scuttling motion.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 36 断页鸢

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Leading paper wing fins ahead of curled spine/tail. Three pages and flutter phases invariant.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 37 空座匣

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Decorated narrow shrine lip and silver hook front. Purple cloth on rear, open rectangular gap through chamber stays transparent.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 38 拉晷者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Silver sundial behind the reaching arms and small pale face. Face/arms to the RIGHT on rows 2–3 and LEFT on 6–7.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 39 持冠差役

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Front crown ornament and front of torso distinguish from simple rear. No head in the gap, hands holding up the same structure, biped gait.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 40 归匣天使

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Silver face is front, hinge-and-veil casing rear. Point central face side RIGHT on rows 2–3 and LEFT on 6–7.

Rigid tall portrait 1:2 sprite sheet with EXACTLY 8 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. SSE (22.5°): near front, nose slightly toward screen RIGHT and DOWN.
2. ESE (67.5°): near right-facing profile, nose clearly RIGHT and a little DOWN. A little chest, not rear.
3. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
4. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
5. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
6. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
7. WSW (292.5°): near left-facing profile, nose clearly LEFT and a little DOWN. A little chest, not rear.
8. SSW (337.5°): near front, nose slightly toward screen LEFT and DOWN.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.

```

## 后斜向修订

这五只怪物采用补绘中的北偏东与北偏西两行。其他六个中间朝向沿用首稿。

### 01 余烬徘徊者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Hood opening and three amber ribs on the front, wicker basket on the back, long wrapped anatomical right arm low.

Rigid square sprite sheet with EXACTLY 4 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
2. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
3. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
4. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.
This four-row correction concentrates on true REAR angles. Row 2 NNE and row 3 NNW show nearly the same round wicker basket covering almost all the back as the original North row, but shifted slightly to opposite sides. Hide amber ribs and face opening in both of these rear rows. In row 2, the small back edge of hood protrudes at upper right of the basket. In row 3 the back edge of hood protrudes at upper left. The long right arm must remain on its wearer’s right around the turn. Row 1 and 4 mostly side, row 1 facing right-away, row 4 facing left-away.
```

### 04 芦哨客

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Bowed straw hood front, use footstep heading, keep elbow clay whistle and reed legs.

Rigid square sprite sheet with EXACTLY 4 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
2. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
3. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
4. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.
On row 2 NNE show the large pale X of sailcloth centered across the BACK, very slightly asymmetric pointing upper right. On row 3 NNW similarly show most of that BACK in the opposite upper-left tilt. Hood opening entirely concealed. Both straw stilt legs must occupy separated still clear positions in all four phases.
```

### 25 冲锋者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Tapered head and U-barrel hoops mark front, heel position distinguishes rear. Two alternating legs.

Rigid square sprite sheet with EXACTLY 4 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
2. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
3. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
4. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.
Row 2 is near-rear with very slight upper-right yaw, and row 3 is near-rear with slight upper-left yaw. Show the broad end of soaked staves of the rear and the two boot heels in both rear diagonals, no curled ram horns visible because they are forward. Recreate the original posture, while showing the hoop anchor point from each side.
```

### 26 投矛者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Open pointed hood, toes mark front; diagonally pointing tips on back. Shutter stays on its anatomical left forearm.

Rigid square sprite sheet with EXACTLY 4 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
2. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
3. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
4. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.
Row 2 and 3 depict its back clearly, with the silver latches centrally arrayed and just the back of the hood tip visible slightly screen right and slightly left respectively. Hide the open black hood shape, show the backs of boots in both near-rear views. Preserve the shield only on the left forearm.
```

### 38 拉晷者

```text
Use case: stylized-concept, game animation sprite art. Create ONLY the intermediate-yaw sprite sheet for the same original monster as Reference 1. Reference 1 is the actual eight-way walk atlas, source for exact identity, rendering, anatomy, palette, motion and four existing walk phases. Do not copy those compass headings. Reference 2 is the exact missing 22.5-degree heading sequence shown with the player as pose/camera template. Do not draw the human. Use the same slightly elevated orthographic HD-2D angle, clean silhouettes, no photorealism, unchanged asymmetry and relative size. Draw the same loop, rotating that same creature to the intermediate heading for every row. Key visual orientation for this creature: Silver sundial behind the reaching arms and small pale face. Face/arms to the RIGHT on rows 2–3 and LEFT on 6–7.

Rigid square sprite sheet with EXACTLY 4 rows and four equal columns, one independently painted full-body sprite per cell. ROW ORDER strictly top to bottom:
1. ENE (112.5°): near right-facing profile, nose clearly RIGHT and a little UP. A little back, not chest.
2. NNE (157.5°): near rear, nose slightly toward screen RIGHT and UP; almost all back.
3. NNW (202.5°): near rear, nose slightly toward screen LEFT and UP; opposite rear yaw.
4. WNW (247.5°): near left-facing profile, nose clearly LEFT and a little UP. A little back, not chest.
In every row show four matching in-place keyframes from the corresponding phases in Reference 1, A contact, A passing, B contact, B passing; use the original flap/roll/hover timing if not a biped. Keep the exact same heading in all four frames of each row. Preserve consistent world scale and ground anchor. Do not repeat the cardinal or 45-degree poses. For shots distinguishing profile/front/back, obey the character feature orientation instead of rotating the flat sprite. Frames require clear margins and wide transparent gutters. PNG with physically empty transparent background, no opaque checkerboard, no shadows or props, no labels, arrows, text, borders, page tabs, or player character.
Rows 2 and 3 use the dull reverse of the disk and largely hide the pale face. The reverse of the sundial fills the upper silhouette like the original North view. The spindle protrudes a little toward screen right (row 2) or left (row 3), and the limbs scuttle away from camera. Do not put the pale face beside the dial in row 2 or row 3. In the outer rows 1 and 4 the disk is mostly oblique.
```
