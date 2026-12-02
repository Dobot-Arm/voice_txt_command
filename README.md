# Language-Guided Object Segmentation and Tracking

Two implementations connect spoken or written object descriptions to video perception:
RVOS produces pixel masks; OVOT produces bounding boxes.

| Project | Pipeline | Output | Entry point |
| --- | --- | --- | --- |
| [RVOS](rvos/README.md) | Whisper / text → Qwen → YOLO-Seg + optical flow | Target mask | `rvos/src/single_video.py` |
| [OVOT](ovot/README.md) | Text query → GroundingDINO → C++ KCF | Target bounding box | `ovot/run.sh` |

## Pipeline

![Two inference pipelines. RVOS grounds a command with Qwen2.5-VL, selects a YOLO mask and propagates it with optical flow. OVOT sends indexed GroundingDINO detections to a KCF tracker that follows the target between corrections.](docs/media/pipeline.png)

**(a) RVOS.** When a command arrives, the system buffers incoming frames while Qwen2.5-VL locates the target. It seeds the mask from the YOLO instance whose box overlaps the predicted box most, then replays the buffered frames. On each subsequent frame, optical flow warps the previous mask. A candidate with positive box overlap supplies the new mask. If none overlaps, the warped mask carries forward. [Segmentation implementation](rvos/src/single_video.py)

**(b) OVOT.** GroundingDINO returns a box with its source frame index. A confident detection near the tracked object confirms its position. A confident detection that starts or corrects a track initializes KCF on the buffered source frame when available and advances it toward the current frame. The dashed arrow marks this asynchronous return. [Detector](ovot/gdino_pipe_server.py) · [Tracker](ovot/kcf_main.cpp)

[Vector PDF](docs/media/pipeline.pdf) · [Editable PowerPoint figure](docs/media/pipeline.pptx)

## Demo

| RVOS · predicted mask | OVOT · tracked box |
| :---: | :---: |
| ![RVOS follows the brown cup with a green mask as the camera moves.](docs/media/rvos-demo.gif) | ![OVOT follows the brown cup with a yellow bounding box as the camera moves.](docs/media/ovot-demo.gif) |

The left clip shows the original 640 × 360 optical-flow run from the September 18 RVOS cup experiment (`video2_brown`, source frames 90–270). The right clip is an excerpt from the archived OVOT demo. Each loop follows its own recording. [Full OVOT video](ovot/demo_brown_cup_640p.mp4)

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
