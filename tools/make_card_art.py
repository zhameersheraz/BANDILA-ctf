"""Cut the portfolio card art from a screenshot of the live site."""

from PIL import Image

src = (
    r"C:\Users\ASUS\.minimax\v2\assets\2026\12\06\16-34-40-311-"
    r"asset_20261206-163440-311_98ab31b8ce29_4dab1fc6-browser-screenshot.png"
)
dst = r"C:\Users\ASUS\Downloads\portfolio\public\art\bandila.jpg"

im = Image.open(src).convert("RGB")
print("source", im.size)

hero = im.crop((0, 0, 1600, 705))

# the card is 1600 by 1000, so the hero sits on a block of its own colour
canvas = Image.new("RGB", (1600, 1000), (47, 86, 216))
canvas.paste(hero, (0, 0))
canvas.save(dst, "JPEG", quality=88, optimize=True)
print("saved", dst, canvas.size)
