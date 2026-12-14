"""Generate SOURCES.md from shared/sources.json (keeps the docs and the About page in sync).

Usage: python scripts/gen_sources.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "shared" / "sources.json").read_text())
lines = ["# Sources, datasets, libraries and licences", "",
         "Everything ParaSight AI uses, where it comes from and under which licence.",
         f"_{data['_note']}_", ""]
for sec in data["sections"]:
    lines += [f"## {sec['title']}", "", "| Name | Source | Licence | How it is used |", "|---|---|---|---|"]
    for it in sec["items"]:
        url = it["url"]
        link = f"[{url}]({url})" if url.startswith("http") else f"`{url}`"
        cells = [it["name"], link, it["license"], it["use"]]
        lines.append("| " + " | ".join(c.replace("|", "/") for c in cells) + " |")
    lines.append("")
lines += ["## Attribution text for the dataset (CC BY 4.0)", "",
          "> Training data: \"ParasiteAI\" dataset, Roboflow Universe (muriungis-workspace), "
          "https://universe.roboflow.com/muriungis-workspace/parasiteai, licensed under CC BY 4.0.", "",
          "> Parasite morphology descriptions: Source: CDC, DPDx - Laboratory Identification of Parasites of Public Health Concern, "
          "https://www.cdc.gov/dpdx/. Use of this material does not imply endorsement by CDC or HHS. Available on the CDC website at no charge.", ""]
(ROOT / "SOURCES.md").write_text("\n".join(lines))
print("wrote SOURCES.md")
