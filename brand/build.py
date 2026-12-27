import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

OUT = Path(__file__).resolve().parent
INK, CHALK, MARKER = "#18342f", "#fffdf6", "#ff5b3a"
LINE = "M4 88 H36 C46 88 46 84 40 80 C27 70 29 56 28 44 L27 12 L49 26 C57 24 67 24 75 26 C84 12 104 12 108 30 C111 46 105 60 97 58 C89 56 88 44 86 36 C95 54 95 72 84 81 C78 85 78 88 86 88 H124"
EYES = [(49, 52), (74, 52)]


def face(ink):
    eyes = "".join(f'<circle cx="{x}" cy="{y}" r="4.7" fill="{ink}"/>' for x, y in EYES)
    return (f'<path d="{LINE}" fill="none" stroke="{ink}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>'
            f'{eyes}<path d="M57.5 65h8l-4 4z" fill="{MARKER}" stroke="{MARKER}" stroke-width="3" stroke-linejoin="round"/>')


def svg(width, height, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:g} {height:g}">{body}</svg>\n'


def wordmark(font_path, x, baseline, size):
    font = TTFont(font_path)
    glyphs, cmap, scale = font.getGlyphSet(), font.getBestCmap(), size / font["head"].unitsPerEm
    paths = []
    for letter in "Strayline":
        glyph = glyphs[cmap[ord(letter)]]
        pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}")
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, x, baseline)))
        paths.append(pen.getCommands())
        x += glyph.width * scale
    return "".join(paths), x


def main(font_path):
    letters, end = wordmark(font_path, 138, 76, 62)
    for name, ink in (("dark", INK), ("light", CHALK)):
        (OUT / f"mark-{name}.svg").write_text(svg(128, 96, face(ink)))
        (OUT / f"logo-{name}.svg").write_text(svg(end + 4, 96, face(ink) + f'<path d="{letters}" fill="{ink}"/>'))
    tile = f'<rect width="128" height="128" rx="28" fill="{INK}"/><svg x="10" y="22" width="108" height="81" viewBox="4 4 120 90">{face(CHALK)}</svg>'
    (OUT / "icon.svg").write_text(svg(128, 128, tile))


if __name__ == "__main__":
    main(sys.argv[1])
