#!/usr/bin/env python3
"""Cut the Stained Glass nativity window into panes and write games/stained-glass/window.js.

Only needed when the picture changes:  pip install shapely  then  python tools/make_glass_window.py
The picture is drawn back to front: each shape covers whatever is behind it.
"""
import json
import math
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import polylabel, polygonize, unary_union

OUT = Path(__file__).resolve().parent.parent / "games" / "stained-glass" / "window.js"
TOUCH = 2.0   # panes "touch" when they share at least this much side

# The window: straight sides with a round top, 100 wide and 132 tall.
window = Polygon([(100, 132), (0, 132)] + [(50 - 50 * math.cos(a), 50 - 50 * math.sin(a))
                                           for a in (math.pi * i / 48 for i in range(49))])


def cut(area, lines):
    """Split an area along straight lead lines."""
    edges = unary_union([area.boundary] + [LineString(line) for line in lines])
    return [face for face in polygonize(edges) if area.contains(face.representative_point())]


layers = []   # (name, color in the finished picture, shape), back to front


def add(name, color, shape):
    layers.append((name, color, shape))


# Night sky, with rays of light spreading from the star.
sky = [[(50, 24), end] for end in [(0, 52), (8, 10), (50, -2), (92, 10), (100, 52)]]
sky += [[(0, 27), (24, 37)], [(100, 27), (76, 37)], [(24, 37), (29, 6)], [(76, 37), (71, 6)]]
for i, face in enumerate(cut(window, sky + [[(0, 66), (100, 66)], [(0, 90), (100, 90)]])):
    add("sky", ["#1d3f8f", "#274fa6", "#17336f"][i % 3], face)

# Hills and ground.
ground = Polygon([(0, 110), (22, 104), (50, 107), (78, 104), (100, 110), (100, 132), (0, 132)])
for i, face in enumerate(cut(ground, [[(26, 100), (18, 134)], [(50, 100), (50, 134)], [(74, 100), (82, 134)],
                                      [(0, 120), (100, 120)]])):
    add("ground", ["#4d7c3a", "#628f3f", "#3f6b37"][i % 3], face)

# The stable: back wall, posts and roof.
wall = Polygon([(17, 66), (50, 46), (83, 66), (83, 108), (17, 108)])
for i, face in enumerate(cut(wall, [[(50, 40), (50, 110)], [(10, 84), (90, 84)], [(50, 62), (17, 98)],
                                    [(50, 62), (83, 98)]])):
    add("wall", ["#8a5a33", "#9d6b3d", "#7a4c2b"][i % 3], face)
add("post", "#5b3a22", Polygon([(10, 68), (17, 66), (17, 108), (10, 108)]))
add("post", "#5b3a22", Polygon([(83, 66), (90, 68), (90, 108), (83, 108)]))
add("roof", "#b9772f", Polygon([(3, 69), (50, 40), (50, 50), (7, 77)]))
add("roof", "#a8662a", Polygon([(50, 40), (97, 69), (93, 77), (50, 50)]))

# Mary, kneeling on the left.
add("halo", "#ffd858", Point(32, 77).buffer(9, 24))
add("veil", "#2f6fd6", Polygon([(32, 69), (38, 72), (41, 90), (23, 90), (26, 72)]))
add("face", "#f1c7a0", Point(32.5, 78).buffer(4.6, 20))
add("robe", "#c23b5a", Polygon([(26, 87), (39, 87), (43, 112), (20, 112)]))

# Joseph, standing on the right.
add("halo", "#ffd858", Point(68, 72).buffer(9, 24))
add("robe", "#7b4fa3", Polygon([(62, 80), (74, 80), (80, 112), (57, 112)]))
add("face", "#e5b088", Point(68, 74).buffer(5.2, 20))
add("staff", "#d9a441", Polygon([(78, 66), (82, 66), (82, 112), (78, 112)]))

# The baby in the manger.
add("halo", "#ffe680", Point(50, 93).buffer(9.5, 24))
add("swaddle", "#f6f1e4", Polygon([(42, 97), (48, 93), (60, 98), (60, 104), (42, 104)]))
add("face", "#f1c7a0", Point(46, 93.5).buffer(4.2, 20))
add("manger", "#c98d3f", Polygon([(37, 101), (63, 101), (58, 112), (42, 112)]))
add("leg", "#8f5f2a", Polygon([(42, 112), (48, 112), (43, 120), (37, 120)]))
add("leg", "#8f5f2a", Polygon([(52, 112), (58, 112), (63, 120), (57, 120)]))

# The star of Bethlehem, shaped like a cross.
add("star", "#ffd23f", Polygon([(50, 6), (54, 20), (66, 24), (54, 28), (50, 44), (46, 28), (34, 24), (46, 20)]))


def parts(shape):
    return [p for p in getattr(shape, "geoms", [shape]) if p.geom_type == "Polygon"]


# What is still visible of each shape once the ones in front are drawn.
panes, covered = [], None
for name, color, shape in reversed(layers):
    shape = shape.intersection(window)
    visible = shape if covered is None else shape.difference(covered)
    covered = shape if covered is None else covered.union(shape)
    for part in parts(visible):
        if part.area > 0.5:
            panes.append([name, color, part])

# A sliver too small to tap joins the neighbor it shares the most side with.
def shared(a, b):
    return a.boundary.intersection(b.buffer(0.02)).length


while True:
    widths = [(polylabel(p[2], 0.1).distance(p[2].boundary), i) for i, p in enumerate(panes)]
    width, i = min(widths)
    if width >= 1.7:
        break
    sliver = panes.pop(i)[2]
    best = max(panes, key=lambda other: shared(sliver, other[2]))
    best[2] = parts(best[2].union(sliver.buffer(0.01)))[0]

panes.sort(key=lambda p: (round(p[2].centroid.y / 8), p[2].centroid.x))   # reading order
adjacent = [[j for j, b in enumerate(panes) if j != i and shared(a[2], b[2]) >= TOUCH]
            for i, a in enumerate(panes)]
for i, list_ in enumerate(adjacent):   # make sure both sides agree
    for j in list_:
        if i not in adjacent[j]:
            adjacent[j].append(i)


def ring(coords):
    return "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in list(coords)[:-1]) + "Z"


data = []
for (name, color, shape), near in zip(panes, adjacent):
    shape = shape.simplify(0.05)
    spot = polylabel(shape, 0.1)
    data.append({
        "name": name, "color": color,
        "d": ring(shape.exterior.coords) + "".join(ring(hole.coords) for hole in shape.interiors),
        "at": [round(spot.x, 2), round(spot.y, 2)],
        "room": round(spot.distance(shape.boundary), 2),
        "near": sorted(near),
    })
outline = ring(window.exterior.coords)
OUT.write_text("// Made by tools/make_glass_window.py. Don't edit by hand.\n"
               f"window.GlassWindow = {json.dumps({'outline': outline, 'panes': data}, separators=(',', ':'))};\n")
degrees = [len(p["near"]) for p in data]
print(len(data), "panes; neighbors", {d: degrees.count(d) for d in sorted(set(degrees))})
