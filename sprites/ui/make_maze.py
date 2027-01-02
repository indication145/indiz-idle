# ไอคอนปุ่มเขาวงกต ui/icons/maze.png วาดด้วยโค้ด 28x28 ขยาย 2 เท่า   ใช้: py sprites/ui/make_maze.py
from pathlib import Path
from PIL import Image, ImageColor
M = ['########.####', '#......#....#', '#.####.#.##.#', '#.#....#.#..#', '#.#.######.##', '#.#.#...#...#', '#.#.#.*.#.#.#', '#.#.#.###.#.#', '#.#.#.....#.#', '#.#.#######.#', '#.#.........#', '#.#########.#', '#...........#']
P = {(8, 0), (8, 1), (9, 1), (10, 1), (11, 1), (11, 2), (11, 3), (10, 3), (10, 4), (10, 5), (9, 5), (9, 6), (9, 7), (9, 8), (8, 8), (7, 8), (6, 8), (5, 8), (5, 7), (5, 6), (5, 5), (6, 5), (6, 6)}  # ด้ายทองถึงใจกลาง
t = Image.new('RGBA', (28, 28), ImageColor.getrgb('#0a0a30') + (255,))
for y in range(13):
    for x in range(13):
        w = M[y][x] == '#' and (x, y) not in P
        for dy in range(2):
            for dx in range(2): t.putpixel((1 + x * 2 + dx, 1 + y * 2 + dy), ImageColor.getrgb(('#e9dcff' if dy == 0 else '#9a7fe0') if w else '#ffd84a' if (x, y) in P else '#3a2470') + (255,))
for q in ((0, 0), (27, 0), (0, 27), (27, 27)): t.putpixel(q, (0, 0, 0, 0))
t.resize((56, 56), Image.NEAREST).save(Path(__file__).resolve().parents[2] / 'game/assets/ui/icons/maze.png', optimize=True)
