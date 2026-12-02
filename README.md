# Language-Guided Object Segmentation and Tracking

Two implementations connect spoken or written object descriptions to video perception:
RVOS produces pixel masks; OVOT produces bounding boxes.

| Project | Pipeline | Output | Entry point |
| --- | --- | --- | --- |
| [RVOS](rvos/README.md) | Whisper / text → Qwen → YOLO-Seg + optical flow | Target mask | `rvos/src/single_video.py` |
| [OVOT](ovot/README.md) | Text query → GroundingDINO → KCF | Target bounding box | `ovot/run.sh` |

On an RTX 4090, the RVOS variant with half-resolution optical flow processed frames after the first mask at **31.9 FPS**, **1.98×** the throughput of StreamingRVOS-1B (16.1 FPS). Its masks matched the full-resolution RVOS variant pixel for pixel on all 403 test frames. [RVOS benchmark](rvos/README.md#benchmark)

Across 18 paired OVOT runs on an RTX 3090, running GroundingDINO asynchronously reduced the tracking thread’s median per-run P95 frame time from **131 ms to 10 ms** compared with synchronous detection on the same frames. In the YCB mustard bottle sequence, the target was fully occluded for 60 frames. The tracker recovered **4–7 frames after the bottle reappeared** across three runs (4, 4 and 7 frames). Recovery began at the first of 10 consecutive frames with box IoU ≥ 0.5.

## Pipeline

![Two inference pipelines. RVOS grounds a command with Qwen2.5-VL, selects a YOLO mask and propagates it with optical flow. OVOT sends indexed GroundingDINO detections to a KCF tracker that follows the target between corrections.](docs/media/pipeline.png)

**(a) RVOS.** When a command arrives, the system buffers incoming frames while Qwen2.5-VL locates the target. It seeds the mask from the YOLO instance whose box overlaps the predicted box most, then replays the buffered frames. On each subsequent frame, optical flow warps the previous mask. A candidate with positive box overlap supplies the new mask. If none overlaps, the warped mask carries forward. [Segmentation implementation](rvos/src/single_video.py)

**(b) OVOT.** GroundingDINO returns a box with its source frame index. A confident detection near the tracked object confirms its position. A confident detection that starts or corrects a track initializes KCF on the buffered source frame when available and advances it toward the current frame. The dashed arrow marks this asynchronous return. [Detector](ovot/gdino_pipe_server.py) · [Tracker](ovot/kcf_main.cpp)

[Vector PDF](docs/media/pipeline.pdf) · [Editable PowerPoint figure](docs/media/pipeline.pptx)

## Demo

| RVOS · predicted mask | OVOT · tracked box |
| :---: | :---: |
| ![RVOS follows the brown cup with a green mask as the camera moves.](docs/media/rvos-demo.gif) | ![OVOT follows the brown cup with a yellow bounding box as the camera moves.](docs/media/ovot-demo.gif) |
