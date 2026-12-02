# Open-Vocabulary Object Tracking

Track one object in a video file using a fixed text query. GroundingDINO returns a bounding box asynchronously. The C++ process uses that detection to initialize or correct a KCF tracker, follows the object between detections, and writes an annotated MP4. [Watch the recorded cup demo](demo_brown_cup_640p.mp4).

## Setup

Use Linux with an NVIDIA GPU. The detector uses CUDA and the build needs a C++17 compiler, pkg-config, wget and OpenCV 4 development libraries **with the contrib tracking module**. On Debian or Ubuntu those libraries are provided by `libopencv-dev` and `libopencv-contrib-dev`.

From the repository root, create a dedicated environment. Install PyTorch and torchvision for your CUDA version, then run setup from `ovot/`. The script installs the Python dependencies, builds `kcf_main` and downloads the GroundingDINO Swin-B weights, config and BERT encoder into `models/`.

```bash
cd ovot
python3 -m venv .venv
source .venv/bin/activate
# Install the CUDA-compatible PyTorch and torchvision wheels in this environment.
bash setup.sh
```

## Track a video

From `ovot/`, pass a video file and a **single-word** query. The detector protocol in this version splits the query on whitespace. The default output is `output.mp4`.

```bash
bash run.sh --video /path/to/input.mp4 --query cup --output tracked.mp4
```

For camera input and multiword queries, see [feature/live-tracker](https://github.com/Liiizhen/voice_txt_command/tree/feature/live-tracker). Its camera mode uses asynchronous detection and motion prediction. Its video-file mode uses KCF.

## Optional voice input

[voice_input.py](voice_input.py) provides a socket listener for applications that want to consume spoken object descriptions. Supply a Whisper ASR pipeline and a callback to `start_voice_listener(asr, on_command)`. The callback receives a dictionary with `action` and `query`. The file tracker above takes its query from `--query` at startup.

For spaCy noun-phrase extraction, install `spacy` and run `python -m spacy download en_core_web_sm` in the same environment. The module uses its built-in text parser when the model is unavailable.

## Historical measurements

The original RTX 5090 demo reported about 3 ms per KCF update and 70 ms per asynchronous detection. It reported 0% skipped frames at 640p and about 4% at 1080p. These are component timings from the recorded-video workflow. [Original measurements](https://github.com/Liiizhen/voice_txt_command/blob/6719aaea88bfb8dbd52db66c734d5877eeede9b8/README.md#performance-rtx-5090).
