"""Outils communs aux animations (palette, export des images et du GIF)."""
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
EXPORTS = ROOT / "python" / "exports"
EXPORTS.mkdir(parents=True, exist_ok=True)

BLEU, ORANGE, VERT = "#1f4e9c", "#e8710a", "#2e8b57"
VIOLET, GRIS, ROUGE = "#6e3ca0", "#6b7280", "#c0392b"

plt.rcParams.update({
    "font.size": 10,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.titleweight": "bold",
    "figure.dpi": 80,
})


def export_animation(name, make_frame, n_frames, fps=8, hold_last=1200):
    """Écrit exports/<name>/frame_0.png ... frame_{n-1}.png et exports/<name>.gif.

    Les PNG sont utilisés par le package LaTeX `animate` ; le GIF sert de
    version autonome (présentation, mail, navigateur).
    """
    out = EXPORTS / name
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("frame_*.png"):
        old.unlink()
    paths = []
    for i in range(n_frames):
        fig = make_frame(i)
        p = out / f"frame_{i}.png"
        fig.savefig(p, dpi=80)          # taille identique pour toutes les images
        plt.close(fig)
        paths.append(p)
    imgs = [Image.open(p).convert("P", palette=Image.ADAPTIVE) for p in paths]
    durations = [int(1000 / fps)] * n_frames
    durations[-1] += hold_last
    imgs[0].save(EXPORTS / f"{name}.gif", save_all=True, append_images=imgs[1:],
                 duration=durations, loop=0, optimize=True)
    print(f"{name}: {n_frames} images (frame_0 ... frame_{n_frames-1}) + GIF")


def save_static(name, fig, dpi=160):
    fig.savefig(EXPORTS / f"{name}.png", dpi=dpi)
    plt.close(fig)
    print(f"{name}.png")
