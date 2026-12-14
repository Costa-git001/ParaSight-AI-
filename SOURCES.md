# Sources, datasets, libraries and licences

Everything ParaSight AI uses, where it comes from and under which licence.
_Single source of truth for everything ParaSight AI uses. SOURCES.md is generated from this file by scripts/gen_sources.py; the web app's About page renders it directly. Licences were checked against the package metadata or the source page in December 2026; re-check before redistribution._

## Datasets - primary (used for training)

| Name | Source | Licence | How it is used |
|---|---|---|---|
| ParasiteAI (Roboflow Universe, workspace 'muriungis-workspace') | [https://universe.roboflow.com/muriungis-workspace/parasiteai](https://universe.roboflow.com/muriungis-workspace/parasiteai) | CC BY 4.0 | Primary training/validation/test data. Bounding boxes for cryptosporidium, entamoeba_histolytica and giardia (2,134 images listed; version 1 has 589). Downloaded by training/download_dataset.py. A stray 'ParasiteAI' label is dropped by prepare_dataset.py. The project poster states the images were gathered from Kaggle and CDC DPDx image libraries; attribute the Roboflow project (CC BY 4.0) when publishing results. |

## Datasets - supplementary (optional, verified open licences)

| Name | Source | Licence | How it is used |
|---|---|---|---|
| Cryptosporidium datasets - Lopez Salguero et al. (Zenodo 7657731) | [https://zenodo.org/record/7657731](https://zenodo.org/record/7657731) | CC BY 4.0 | Cryptosporidium and Giardia images with YOLO .txt labels; can be merged with prepare_dataset.py. |
| ParasitoBank - helminths and protozoa in coprological samples (Mendeley Data 10.17632/725hpzpwzf.1) | [https://data.mendeley.com/datasets/725hpzpwzf/1](https://data.mendeley.com/datasets/725hpzpwzf/1) | CC BY 4.0 | 779 images with YOLO boxes; Giardia duodenalis and Entamoeba complex classes map onto ParaSight classes (see ALIASES). |
| Cryptosporidium spp. and Giardia spp. Parasite Image with Distortion (Mendeley Data vs95hjsmk7) | [https://data.mendeley.com/datasets/vs95hjsmk7/1](https://data.mendeley.com/datasets/vs95hjsmk7/1) | CC BY 4.0 | Robustness testing on distorted images (annotation format must be checked before training). |
| Smartphone microscopy (oo)cysts of Giardia and Cryptosporidium - Nakarmi et al. (Zenodo 7813183) | [https://zenodo.org/record/7813183](https://zenodo.org/record/7813183) | CC BY 4.0 | Smartphone-microscope images (5.3 GB) - relevant for the phone-capture use case; see arXiv 2304.05339. |
| Protozoan Parasite Image Dataset (Kaggle, ankushmallick) | [https://www.kaggle.com/datasets/ankushmallick/protozoan-parasite-image-dataset](https://www.kaggle.com/datasets/ankushmallick/protozoan-parasite-image-dataset) | Not stated on the public page - confirm on Kaggle before use | Candidate Kaggle source (classification images, three protozoa). Not used by default. |

## Reference material (morphology, life stages, 3D model design)

| Name | Source | Licence | How it is used |
|---|---|---|---|
| CDC DPDx - Giardiasis | [https://www.cdc.gov/dpdx/giardiasis/index.html](https://www.cdc.gov/dpdx/giardiasis/index.html) | U.S. Government work, public domain; credit 'Source: CDC'. Some images are credited to third parties (e.g. state laboratories) and may be restricted. | Cyst/trophozoite size, nuclei, flagella, ventral disk, median bodies. |
| CDC DPDx - Amebiasis | [https://www.cdc.gov/dpdx/amebiasis/index.html](https://www.cdc.gov/dpdx/amebiasis/index.html) | U.S. Government work, public domain; credit 'Source: CDC' | Cyst/trophozoite size, nuclei, karyosome, peripheral chromatin, chromatoid bodies, ingested RBCs. |
| CDC DPDx - Cryptosporidiosis | [https://www.cdc.gov/dpdx/cryptosporidiosis/index.html](https://www.cdc.gov/dpdx/cryptosporidiosis/index.html) | U.S. Government work, public domain; credit 'Source: CDC' | Oocyst size, sporozoites, modified acid-fast staining appearance. |
| CDC - Use of Agency Materials | [https://www.cdc.gov/other/agencymaterials.html](https://www.cdc.gov/other/agencymaterials.html) | Policy page | Reuse conditions for CDC content: attribution, no endorsement implied, third-party images excepted. |
| WHO - Bench Aids for the Diagnosis of Intestinal Parasites, 2nd ed. (2019) | [https://www.who.int/publications/i/item/9789241515344](https://www.who.int/publications/i/item/9789241515344) | CC BY-NC-SA 3.0 IGO | Staining procedures used in the virtual lab (saline, iodine, modified acid-fast). |

## Related research (literature review)

| Name | Source | Licence | How it is used |
|---|---|---|---|
| Anantrasirichai et al. (2022) ICIP 2022 Challenge on Parasitic Egg Detection and Classification | [https://arxiv.org/abs/2208.06063](https://arxiv.org/abs/2208.06063) | arXiv preprint | State of the art; the Chula 11-class egg dataset (IEEE DataPort, registration required) covers helminth eggs, not the three protozoa targeted here. |
| Nakarmi et al. Deep-learning assisted detection of (oo)cysts of Giardia and Cryptosporidium on smartphone microscopy images | [https://arxiv.org/abs/2304.05339](https://arxiv.org/abs/2304.05339) | arXiv preprint | Closest related work: YOLO-family detectors for Giardia/Cryptosporidium on phone microscopes. |
| Oyibo et al. (2024) A lightweight deep-learning model for parasite egg detection in microscopy images. Parasites & Vectors | [https://doi.org/10.1186/s13071-024-06503-2](https://doi.org/10.1186/s13071-024-06503-2) | Open access (CC BY 4.0) | Lightweight detector design and robustness to imaging conditions. |
| ParasitoBank data article (PMC11786663) | [https://pmc.ncbi.nlm.nih.gov/articles/PMC11786663/](https://pmc.ncbi.nlm.nih.gov/articles/PMC11786663/) | CC BY 4.0 | Dataset description and annotation method. |
| LIDS-UNICAMP intestinal parasites datasets | [https://github.com/LIDS-UNICAMP/intestinal-parasites-datasets](https://github.com/LIDS-UNICAMP/intestinal-parasites-datasets) | See repository | Cited in the proposal as a candidate source (segmentation masks). |

## Model and training

| Name | Source | Licence | How it is used |
|---|---|---|---|
| Ultralytics YOLOv8 (yolov8m.pt, COCO-pretrained) | [https://github.com/ultralytics/ultralytics](https://github.com/ultralytics/ultralytics) | AGPL-3.0 (Enterprise licence needed for closed-source commercial use) | Object detector architecture and pretrained weights; training, validation, inference. |
| PyTorch | [https://github.com/pytorch/pytorch](https://github.com/pytorch/pytorch) | BSD-3-Clause | Deep-learning runtime used by Ultralytics. |
| roboflow (Python package) | [https://github.com/roboflow/roboflow-python](https://github.com/roboflow/roboflow-python) | Apache-2.0 | Dataset download in YOLOv8 format. |
| PyYAML | [https://github.com/yaml/pyyaml](https://github.com/yaml/pyyaml) | MIT | Reading/writing data.yaml. |
| Google Colab (Tesla T4 GPU runtime) | [https://colab.research.google.com/](https://colab.research.google.com/) | Hosted service (Google terms of service) | Training environment for the notebook. |
| Roboflow (annotation platform) | [https://roboflow.com/](https://roboflow.com/) | Hosted service (Roboflow terms) | Bounding-box annotation and dataset versioning. |

## Backend libraries

| Name | Source | Licence | How it is used |
|---|---|---|---|
| FastAPI | [https://github.com/fastapi/fastapi](https://github.com/fastapi/fastapi) | MIT | REST API framework and OpenAPI docs. |
| Uvicorn | [https://github.com/encode/uvicorn](https://github.com/encode/uvicorn) | BSD-3-Clause | ASGI server. |
| python-multipart | [https://github.com/Kludex/python-multipart](https://github.com/Kludex/python-multipart) | Apache-2.0 | Multipart image uploads. |
| SQLAlchemy | [https://github.com/sqlalchemy/sqlalchemy](https://github.com/sqlalchemy/sqlalchemy) | MIT | ORM / database access. |
| SQLite | [https://www.sqlite.org/copyright.html](https://www.sqlite.org/copyright.html) | Public domain | Default database (PostgreSQL supported via PARASIGHT_DATABASE_URL). |
| Pillow | [https://github.com/python-pillow/Pillow](https://github.com/python-pillow/Pillow) | MIT-CMU (HPND) | Image decoding, validation, metadata stripping, annotation. |
| NumPy | [https://github.com/numpy/numpy](https://github.com/numpy/numpy) | BSD-3-Clause | Image-quality metrics and demo detector. |
| ReportLab | [https://www.reportlab.com/opensource/](https://www.reportlab.com/opensource/) | BSD | PDF preliminary reports. |
| pytest | [https://github.com/pytest-dev/pytest](https://github.com/pytest-dev/pytest) | MIT | Automated tests. |
| HTTPX | [https://github.com/encode/httpx](https://github.com/encode/httpx) | BSD-3-Clause | Test client transport. |

## Frontend libraries

| Name | Source | Licence | How it is used |
|---|---|---|---|
| React / React DOM | [https://github.com/facebook/react](https://github.com/facebook/react) | MIT | User interface. |
| React Router | [https://github.com/remix-run/react-router](https://github.com/remix-run/react-router) | MIT | Page routing. |
| three.js | [https://github.com/mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT | WebGL 3D rendering. |
| React Three Fiber (@react-three/fiber) | [https://github.com/pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) | MIT | React renderer for three.js. |
| @react-three/drei | [https://github.com/pmndrs/drei](https://github.com/pmndrs/drei) | MIT | OrbitControls and ContactShadows helpers. |
| Vite and @vitejs/plugin-react | [https://github.com/vitejs/vite](https://github.com/vitejs/vite) | MIT | Dev server and production build. |
| Vitest | [https://github.com/vitest-dev/vitest](https://github.com/vitest-dev/vitest) | MIT | Frontend unit tests. |

## Assets and tooling

| Name | Source | Licence | How it is used |
|---|---|---|---|
| 3D parasite models | `frontend/src/components/three/` | Original work in this repository (procedural geometry in code) | Built from three.js primitives using CDC DPDx morphology; no third-party 3D assets or textures. (The poster mentions Blender; Blender-made .glb models can replace these later.) |
| Virtual-lab microscope fields | `frontend/src/lib/fieldRenderer.js` | Original work (procedurally drawn at runtime) | No third-party images are bundled with the app. |
| Icons and logo | `frontend/public/favicon.svg` | Original work; emoji are rendered by the user's system font | UI icons. |
| Docker / Docker Compose | [https://www.docker.com/](https://www.docker.com/) | Apache-2.0 (Docker Engine / Compose) | Containerised deployment. |
| nginx (official image) | [https://hub.docker.com/_/nginx](https://hub.docker.com/_/nginx) | BSD-2-Clause | Serves the built frontend and proxies /api in Docker. |
| python:3.11-slim and node:22-alpine images | [https://hub.docker.com/_/python](https://hub.docker.com/_/python) | PSF / MIT (see image docs) | Container base images. |

## Attribution text for the dataset (CC BY 4.0)

> Training data: "ParasiteAI" dataset, Roboflow Universe (muriungis-workspace), https://universe.roboflow.com/muriungis-workspace/parasiteai, licensed under CC BY 4.0.

> Parasite morphology descriptions: Source: CDC, DPDx - Laboratory Identification of Parasites of Public Health Concern, https://www.cdc.gov/dpdx/. Use of this material does not imply endorsement by CDC or HHS. Available on the CDC website at no charge.
