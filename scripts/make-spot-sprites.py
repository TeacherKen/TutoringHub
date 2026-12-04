# Spot the Difference: measures each picture the puzzles use (where the drawing sits inside its
# picture, whether it is colourful enough to recolour, and whether flipping it shows) and writes
# src/lib/games/spotSprites.ts. Run again after adding pictures:  python3 scripts/make-spot-sprites.py
from PIL import Image, ImageOps, ImageStat
import colorsys, glob, json, os
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')
GROUPS = {
  'tree':   ['scene/tree.png', 'scene/treePine.png', 'scene/treePineOrange.png', 'scene/treePalm.png', 'scene/treePineSnow.png', 'scene/treeSnow.png'],
  'bush':   ['scene/bush1.png', 'scene/bush3.png', 'garden/bush.png', 'garden/grass.png', 'shop/u_plant.png', 'garden/plantPurple.png', 'garden/mushroomRed.png', 'garden/rock.png'],
  'house':  ['scene/house1.png', 'scene/houseSmall1.png', 'scene/castleSmall.png', 'scene/towerSmall.png', 'market/stall.png'],
  'person': ['heroes/femaleAdventurer_idle.png', 'heroes/femalePerson_idle.png', 'heroes/maleAdventurer_idle.png', 'heroes/malePerson_idle.png',
             'heroes/femaleAdventurer_cheer0.png', 'heroes/femalePerson_cheer0.png', 'heroes/maleAdventurer_cheer0.png', 'heroes/malePerson_cheer0.png',
             'heroes/maleAdventurer_kick.png', 'heroes/femalePerson_run0.png', 'heroes/maleAdventurer_run0.png', 'heroes/robot_idle.png', 'heroes/zombie_idle.png'],
  'animal': [f'animals/{a}.png' for a in ['bear','chick','dog','duck','elephant','frog','giraffe','goat','hippo','horse','monkey','owl','panda','parrot','penguin','pig','rabbit','snake','zebra']],
  'thing':  ['shop/apple.png','shop/banana.png','shop/bubbletea.png','shop/candy.png','shop/car.png','shop/cookie.png','shop/icecream.png','shop/juice.png','shop/kite.png','shop/milk.png','shop/teddy.png',
             'shop/u_basket.png','shop/u_drinks.png','shop/u_fish.png','shop/u_sign.png','items/axe.png','items/boat.png','items/bow.png','items/fishingpole.png','items/hammer.png','items/minecart.png',
             'items/pot.png','items/shovel.png','items/stew.png','items/torch.png','items/water.png','items/wheat.png','items/meat.png','items/shell.png','items/fish.png','items/seed.png',
             'pirate/chest.png','pirate/ball.png','pirate/coin.png','garden/sign.png','garden/fence.png','race/car_red.png','race/car_blue.png','race/car_green.png','race/car_yellow.png',
             'gems/gemBlue.png','gems/gemRed.png','gems/gemGreen.png','gems/gemYellow.png','dice/die_red.png','cards/chipRedWhite.png','cards/chipBlueWhite.png'],
  'space':  ['space/planet.png','space/planet2.png','space/ufo.png','space/ufo_pink.png','space/ufo_yellow.png','space/star.png','aliens/alienBeige_square.png','aliens/alienBlue_square.png',
             'aliens/alienGreen_round.png','aliens/alienPink_round.png','aliens/alienYellow_suit.png','robots/rocket_blue.png','robots/rocket_red.png','robots/blue_jump.png','robots/red_jump.png','gems/sparkle.png'],
}
out = []
for group, files in GROUPS.items():
  for f in files:
    p = os.path.join(ROOT, 'games/art', f)
    if not os.path.exists(p):
      print('missing', f); continue
    im = Image.open(p).convert('RGBA')
    w, h = im.size
    bb = im.getbbox() or (0, 0, w, h)
    c = im.crop(bb)
    a = c.split()[3]
    # colourful: average saturation of the drawing
    small = c.resize((max(1, c.width // 4), max(1, c.height // 4)))
    sats = []
    for (r, g, b, al) in small.getdata():
      if al > 128:
        sats.append(colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)[1])
    sat = sum(sats) / max(1, len(sats))
    # flipping shows: how different the drawing is from its mirror
    m = ImageOps.mirror(c)
    diff = sum(abs(x - y) for x, y in zip(c.convert('L').resize((32, 32)).getdata(), m.convert('L').resize((32, 32)).getdata())) / (32 * 32 * 255)
    adiff = sum(abs(x - y) for x, y in zip(a.resize((32, 32)).getdata(), ImageOps.mirror(a).resize((32, 32)).getdata())) / (32 * 32 * 255)
    out.append({
      'src': f, 'g': group, 'a': round(w / h, 3),
      # where the drawing sits in the picture (fractions): left, top, right, bottom
      'box': [round(bb[0] / w, 3), round(bb[1] / h, 3), round(bb[2] / w, 3), round(bb[3] / h, 3)],
      'colour': sat > 0.3, 'flip': (diff + adiff) > 0.12,
    })
ts = '// Made by scripts/make-spot-sprites.py: the pictures Spot the Difference builds its scenes from (Kenney, CC0).\n'
ts += '// a: width ÷ height of the picture; box: where the drawing sits in it (left, top, right, bottom, as fractions);\n'
ts += '// colour: colourful enough that a colour change shows; flip: looks different when flipped.\n'
ts += 'export type SpotSprite = { src: string; g: "tree" | "bush" | "house" | "person" | "animal" | "thing" | "space"; a: number; box: [number, number, number, number]; colour: boolean; flip: boolean };\n'
ts += 'export const SPOT_SPRITES: SpotSprite[] = ' + json.dumps(out, indent=0).replace('\n', '') + ';\n'
open(os.path.join(os.path.dirname(__file__), '..', 'src/lib/games/spotSprites.ts'), 'w').write(ts)
print(len(out), 'sprites;', sum(o['colour'] for o in out), 'colourful;', sum(o['flip'] for o in out), 'flippable')
for o in out: print(o['src'], o['colour'], o['flip'])
