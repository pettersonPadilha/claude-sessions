"""Icone do app: squircle da paleta do Fulgor + linhas de sessao em laranja Claude."""
from PIL import Image, ImageDraw, ImageFilter

S = 1024
RADIUS = int(S * 0.225)

CANVAS_TOP = (30, 24, 42)
CANVAS_BOTTOM = (12, 10, 17)
LINE = (42, 33, 56)
ACCENT_LEFT = (233, 158, 128)   # ponta clara do gradiente
ACCENT_RIGHT = (203, 103, 72)   # ponta quente


def rounded_mask(size, radius):
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size, size], radius=radius, fill=255)
    return mask


def linear_gradient(size, start, end, diagonal):
    grad = Image.new("RGB", (size, size))
    pixels = grad.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1)) if diagonal else x / (size - 1)
            pixels[x, y] = tuple(
                round(start[i] + (end[i] - start[i]) * t) for i in range(3)
            )
    return grad


base = linear_gradient(S, CANVAS_TOP, CANVAS_BOTTOM, diagonal=True).convert("RGBA")

# Geometria das barras, centralizada no quadro.
pad = int(S * 0.165)
bar_h = int(S * 0.125)
gap = int(S * 0.072)
block_h = 3 * bar_h + 2 * gap
top = (S - block_h) // 2
widths = (1.0, 0.71, 0.43)
alphas = (255, 208, 158)

bars = [
    (pad, top + i * (bar_h + gap), pad + int((S - pad * 2) * ratio), bar_h, alpha)
    for i, (ratio, alpha) in enumerate(zip(widths, alphas))
]

# Brilho difuso centrado no bloco de barras.
glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse(
    [int(S * 0.06), top - int(S * 0.06), int(S * 0.82), top + block_h + int(S * 0.06)],
    fill=(217, 119, 87, 62),
)
base.alpha_composite(glow.filter(ImageFilter.GaussianBlur(int(S * 0.1))))

# Sombra sob as barras: separa o laranja do fundo sem escurecer o conjunto.
shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
shadow_draw = ImageDraw.Draw(shadow)
for x0, y0, x1, h, _ in bars:
    shadow_draw.rounded_rectangle(
        [x0, y0 + int(S * 0.012), x1, y0 + h + int(S * 0.012)],
        radius=h // 2,
        fill=(0, 0, 0, 95),
    )
base.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(int(S * 0.018))))

# Barras com gradiente horizontal (claro -> quente), recortado por mascara.
bar_mask = Image.new("L", (S, S), 0)
mask_draw = ImageDraw.Draw(bar_mask)
for x0, y0, x1, h, alpha in bars:
    mask_draw.rounded_rectangle([x0, y0, x1, y0 + h], radius=h // 2, fill=alpha)

bar_layer = linear_gradient(S, ACCENT_LEFT, ACCENT_RIGHT, diagonal=False).convert("RGBA")
bar_layer.putalpha(bar_mask)
base.alpha_composite(bar_layer)

# Luz na borda superior + contorno na cor de linha da UI.
sheen = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(sheen).rounded_rectangle(
    [int(S * 0.018), int(S * 0.018), int(S * 0.982), int(S * 0.982)],
    radius=int(RADIUS * 0.95),
    outline=(255, 255, 255, 30),
    width=int(S * 0.005),
)
base.alpha_composite(sheen)
ImageDraw.Draw(base).rounded_rectangle(
    [0, 0, S - 1, S - 1], radius=RADIUS, outline=(*LINE, 255), width=int(S * 0.008)
)

base.putalpha(rounded_mask(S, RADIUS))
base.resize((512, 512), Image.LANCZOS).save(
    "/home/petterson/Downloads/claude-sessions/build/icon.png"
)
print("ok")
