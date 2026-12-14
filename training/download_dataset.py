"""Download the ParaSight AI source dataset from Roboflow Universe in YOLOv8 format.

Primary dataset
    Roboflow Universe project "parasiteai" (workspace "muriungis-workspace")
    https://universe.roboflow.com/muriungis-workspace/parasiteai
    Classes: cryptosporidium, entamoeba_histolytica, giardia (+ a stray "ParasiteAI" label that
    prepare_dataset.py drops). Licence: CC BY 4.0 - attribution required (see SOURCES.md).

Usage
    export ROBOFLOW_API_KEY=xxxxx        # free key: https://app.roboflow.com/settings/api
    python download_dataset.py --version 1 --out ../datasets/raw

The API key is read from the environment and never written to disk or logs.
"""
from __future__ import annotations

import argparse
import os
import sys

WORKSPACE = "muriungis-workspace"
PROJECT = "parasiteai"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--version", type=int, default=int(os.environ.get("ROBOFLOW_VERSION", 1)),
                        help="Roboflow dataset version number (see the project's Versions tab)")
    parser.add_argument("--out", default="../datasets/raw/parasiteai", help="download folder")
    parser.add_argument("--workspace", default=WORKSPACE)
    parser.add_argument("--project", default=PROJECT)
    args = parser.parse_args()

    api_key = os.environ.get("ROBOFLOW_API_KEY")
    if not api_key:
        print("ERROR: set ROBOFLOW_API_KEY (free account: https://app.roboflow.com/settings/api)", file=sys.stderr)
        return 2

    from roboflow import Roboflow  # imported lazily so --help works without the package

    rf = Roboflow(api_key=api_key)
    project = rf.workspace(args.workspace).project(args.project)
    dataset = project.version(args.version).download("yolov8", location=args.out, overwrite=True)
    print(f"Downloaded {args.workspace}/{args.project} v{args.version} to {dataset.location}")
    print("Next: python prepare_dataset.py --sources", dataset.location)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
