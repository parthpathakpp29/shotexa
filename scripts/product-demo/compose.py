"""Turns the captured steps into the homepage demo video and poster. Needs Pillow and imageio-ffmpeg."""
import json
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

work, target = Path(sys.argv[1]), Path(sys.argv[2])
steps = json.loads((work / "steps.json").read_text(encoding="utf8"))
FPS, SIZE, SCALE = 30, (1600, 900), 1.25
FONT = ImageFont.truetype(sys.argv[3] if len(sys.argv) > 3 else "segoeuib.ttf", 28)


def pointer():
    k = 4
    image = Image.new("RGBA", (40 * k, 52 * k))
    shape = [(4, 3), (4, 39), (13, 31), (19, 46), (26, 43), (20, 28), (32, 28)]
    ImageDraw.Draw(image).polygon([(x * k, y * k) for x, y in shape], fill="#1c1714", outline="white", width=3 * k)
    return image.resize((40, 52), Image.LANCZOS)


def caption(text):
    width = int(FONT.getlength(text)) + 44
    k = 2
    pill = Image.new("RGBA", (width * k, 52 * k))
    ImageDraw.Draw(pill).rounded_rectangle((0, 0, width * k - 1, 52 * k - 1), 12 * k, fill=(28, 23, 20, 238))
    pill = pill.resize((width, 52), Image.LANCZOS)
    ImageDraw.Draw(pill).text((22, 25), text, font=FONT, fill="white", anchor="lm")
    return pill


def ease(t):
    return t * t * (3 - 2 * t)


POINTER = pointer()
pills = {s["caption"]: caption(s["caption"]) for s in steps}
screens = [Image.open(work / s["image"]).convert("RGB") for s in steps]
command = [imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1600x900", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "veryslow", "-crf", "24", "-tune", "animation", "-pix_fmt", "yuv420p", "-g", "150", "-movflags", "+faststart", "-map_metadata", "-1", "-an", str(target / "shotexa-tour.mp4")]
encoder = subprocess.Popen(command, stdin=subprocess.PIPE)
at = (880.0, 620.0)
frames = 0


def emit(screen, text, position, ring=0.0):
    global frames
    frame = screen.copy()
    pill = pills[text]
    # The header is empty here in every step, so the caption never covers the work or its result.
    frame.paste(pill, (768 - pill.width // 2, 14), pill)
    if ring:
        radius = int(14 + 26 * ring)
        layer = Image.new("RGBA", (120, 120))
        ImageDraw.Draw(layer).ellipse((60 - radius, 60 - radius, 60 + radius, 60 + radius), outline=(198, 79, 40, int(220 * (1 - ring))), width=6)
        frame.paste(layer, (int(position[0]) - 60, int(position[1]) - 60), layer)
    frame.paste(POINTER, (int(position[0]) - 4, int(position[1]) - 3), POINTER)
    encoder.stdin.write(frame.tobytes())
    frames += 1


for index, step in enumerate(steps):
    screen = screens[index]
    if index:
        for i in range(5):
            emit(Image.blend(screens[index - 1], screen, (i + 1) / 5), step["caption"], at)
    for _ in range(round(step["hold"] * FPS)):
        emit(screen, step["caption"], at)
    if "click" in step:
        goal = (step["click"][0] * SCALE, step["click"][1] * SCALE)
        start, travel = at, 20
        for i in range(travel):
            k = ease((i + 1) / travel)
            emit(screen, step["caption"], (start[0] + (goal[0] - start[0]) * k, start[1] + (goal[1] - start[1]) * k))
        at = goal
        for i in range(7):
            emit(screen, step["caption"], at, (i + 1) / 8)
encoder.stdin.close()
if encoder.wait():
    raise SystemExit("ffmpeg failed")
screens[0].resize((1280, 720), Image.LANCZOS).save(target / "shotexa-tour-poster.webp", quality=82, method=6)
print(f"{frames / FPS:.1f} s, {(target / 'shotexa-tour.mp4').stat().st_size:,} bytes; poster {(target / 'shotexa-tour-poster.webp').stat().st_size:,} bytes")
