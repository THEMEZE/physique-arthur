"""Génère toutes les animations et figures Python du projet."""
import subprocess, sys
from pathlib import Path

ici = Path(__file__).parent
for s in ["decroissance_radioactive", "interferences", "double_fente_electrons", "orbitales", "fusion",
          "systeme_deux_niveaux", "spectre_hydrogene", "energie_liaison", "dilatation_temps",
          "intrication_correlations"]:
    subprocess.run([sys.executable, str(ici / f"{s}.py")], check=True, cwd=ici)
