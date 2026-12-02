# Language-Guided Object Segmentation and Tracking

Two implementations connect spoken or written object descriptions to video perception:
RVOS produces pixel masks; OVOT produces bounding boxes.

| Project | Pipeline | Output | Entry point |
| --- | --- | --- | --- |
| [RVOS](rvos/README.md) | Whisper / text → Qwen → YOLO-Seg + optical flow | Target mask | `rvos/src/single_video.py` |
| [OVOT](ovot/README.md) | Text query → GroundingDINO → C++ KCF | Target bounding box | `ovot/run.sh` |

## Repository layout

```text
rvos/       Original referring-video-object-segmentation implementation
ovot/       GroundingDINO + KCF implementation and demo
```

Each project keeps its own dependencies, models, setup instructions and runtime directory.
Start with the project README; these historical prototypes have documented runtime limitations.
Neither project currently provides a robot-control integration.

## RVOS

Language selects an object, YOLO supplies instance masks, and optical flow associates the target across frames.
The directory also contains the earlier audio-to-command and image-localization tools.
See [setup and video workflow](rvos/README.md).

## OVOT

GroundingDINO locates the described object and a lightweight KCF tracker follows its bounding box.
See [setup, demo and current limitations](ovot/README.md).

[Download the OVOT demo](ovot/demo_brown_cup_640p.mp4).

## Branches and source versions

Both projects now live together on `main`; use directories to select a project.

| Historical branch | Role | Imported version |
| --- | --- | --- |
| `referring-video-object-segmentation` | Original RVOS snapshot | `02c2796` → `rvos/` |
| `open-vocabulary-object-tracking` | Original OVOT snapshot | `6719aae` → `ovot/` |
| `feature/live-tracker` | Camera and motion-prediction extension of OVOT | Kept separate; not imported |

Future feature work can use short-lived branches and merge into the relevant directory on `main`.
Historical branches remain available for reproducing earlier layouts.
The separate StreamingRVOS / Cutie research experiments are not included in this repository.
