"""python3 dev/ui.sheet.py out.png cols height name... : tile .shots/ui-*.png for review."""
import sys
from PIL import Image
out, cols, h, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f'.shots/ui-{n}.png').convert('RGB') for n in names]; ims = [i.resize((round(i.width * h / i.height), h)) for i in ims]; w = max(i.width for i in ims)
s = Image.new('RGB', (cols * (w + 8), -(-len(ims) // cols) * (h + 8)), (90, 0, 90))
for k, i in enumerate(ims): s.paste(i, ((k % cols) * (w + 8), (k // cols) * (h + 8)))
s.save(out)
