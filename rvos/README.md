# Referring Video Object Segmentation (RVOS)

Source: `referring-video-object-segmentation` at `02c2796`.
This directory preserves the original Python implementation, including its earlier command tools.

## Video segmentation

`src/single_video.py` accepts audio or text over a TCP socket, uses Qwen2.5-VL to locate the requested object, selects a YOLO instance mask, and propagates the target using optical flow and YOLO association.
The output is an on-screen target mask. YOLO candidate coverage still limits which objects can be segmented.

Use a separate Python environment from OVOT. From the repository root:

```bash
cd rvos
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install numpy opencv-python ultralytics
cd src
python single_video.py --video /absolute/path/input.mp4 --input-mode text
```

The default CUDA / 4-bit configuration requires compatible GPU dependencies.
Place local model snapshots at `rvos/hf_models/Qwen2.5-VL-7B-Instruct` and, for audio mode, `rvos/hf_models/whisper-small`, or pass explicit model paths.
YOLO defaults to `yolov8l-seg.pt` in the runtime directory; `--yolo-model` accepts another path.

The process waits for a TCP client before processing video. In another terminal, connect to localhost port 50007:

```bash
nc 127.0.0.1 50007
```

Send a description such as `Please segment the white cup.` followed by Enter.
Audio mode instead expects a raw audio socket stream; it does not open the local microphone itself.

## Scope and legacy tools

- This is the historical Qwen + YOLO + optical-flow pipeline, not StreamingRVOS or Cutie.
- Run the video command from `rvos/src/` so its default relative model paths resolve correctly.
- `download.sh` downloads COCO datasets; it is not a model installer and is not needed for the video workflow above.
- `script.sh` and some benchmark utilities retain original machine-specific paths; adapt those before use.
- Runtime inference and performance have not been revalidated as part of the directory migration.

## Earlier command workflows

From `rvos/`, the standalone workflow converts an audio file into command JSON:

```bash
python workflow.py --audio /absolute/path/command.wav --output command.json
```

The split helpers live under `src/`:

```bash
python src/asr_whisper.py --audio /absolute/path/command.wav --output transcript.txt
python src/command_from_text.py --text-file transcript.txt --output command.json
```

For transcript plus image localization, `bbox_from_vlm.py` is in `rvos/`:

```bash
python bbox_from_vlm.py --text-file transcript.txt --image /absolute/path/image.png --output command_bbox.json
```

Example command output:

```json
{
  "action": "grasp",
  "object": "cup",
  "attributes": ["red"]
}
```
