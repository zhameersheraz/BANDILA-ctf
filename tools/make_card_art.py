"""Cut the card art for the portfolio from a screenshot of the live site."""

from PIL import Image

src = (
    r"C:\Users\ASUS\.minimax\v2\assets\2026\12\06\15-54-58-118-"
    r"asset_20261206-155458-118_a3e60d09462f_87c47030-browser-screenshot.png"
)
dst = r"C:\Users\ASUS\Downloads\portfolio\public\art\pasok.jpg"

im = Image.open(src).convert("RGB")
print("source", im.size)

# the top of the page: header, the wordmark and the opening line
crop = im.crop((0, 0, 833, 521))
card = crop.resize((1600, 1000), Image.LANCZOS)
card.save(dst, "JPEG", quality=88, optimize=True)
print("saved", dst, card.size)
