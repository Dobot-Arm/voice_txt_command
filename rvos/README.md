# Referring Video Object Segmentation

Ask for an object in a recorded video, for example “segment the white cup”. Qwen2.5-VL locates the object in the frame where the command arrives. YOLO-Seg supplies candidate masks, and optical flow associates the selected mask with candidates in later frames. The OpenCV window displays the target mask over the video.

## Benchmark

Optical flow accounted for about 72% of frame processing time in the original pipeline. The video script computes flow at the frame resolution. The benchmark variant halves the width and height for flow estimation while keeping the output masks at 640 × 360. Both RVOS variants produced identical masks on all 403 test frames.

| Pipeline | FPS after first mask | Time to first mask | FPS including first mask |
| --- | ---: | ---: | ---: |
| RVOS · 640 × 360 flow | 13.8 | 1.99 s | 11.5 |
| RVOS · 320 × 180 flow | **31.9** | 2.02 s | **21.6** |
| StreamingRVOS-1B | 16.1 | **0.25 s** | 15.7 |

Each pipeline ran three times on the same RTX 4090 with identical text queries and predecoded frames from three cup clips. After the first mask in each clip, 400 frames remained per run. Timing covers inference from RGB input to CPU mask and excludes model loading, video decoding and display.

## Setup

From the repository root, create a dedicated environment. The default video configuration uses an NVIDIA GPU, 4-bit model loading and an OpenCV display. Install PyTorch and torchvision for your CUDA version before installing the remaining requirements.

```bash
cd rvos
python3 -m venv .venv
source .venv/bin/activate
# Install the CUDA-compatible PyTorch and torchvision wheels in this environment.
python -m pip install -r requirements.txt
```

Place a local Qwen2.5-VL-7B-Instruct snapshot in `rvos/hf_models/Qwen2.5-VL-7B-Instruct/`. Audio input also needs `rvos/hf_models/whisper-small/`. The segmenter looks for `yolov8l-seg.pt` in the working directory. You can supply explicit paths with `--vlm-model`, `--asr-model` and `--yolo-model`.

## Segment a video

In the activated environment, start the server from `rvos/src/` so the default model paths resolve. Replace the video path with your own.

```bash
cd src
python single_video.py --video /path/to/input.mp4 --input-mode text
```

Once the server is listening, send a newline-terminated instruction from a second terminal. Playback starts when the client connects.

```bash
printf 'Please segment the white cup.\n' | nc 127.0.0.1 50007
```

For spoken commands, select `--input-mode audio` and stream raw 16 kHz mono signed 16-bit PCM to the same socket. Whisper transcribes each utterance before target selection. Video playback and the mask overlay appear on the server's display.

## File-based tools

Run these commands from `rvos/` in the activated environment. Whisper uses FFmpeg to decode input audio files. The audio-to-command workflow also loads the text model from `hf_models/qwen2.5-7b-instruct/` by default.

```bash
# Audio file → transcript
python src/asr_whisper.py -a src/segment.wav -o transcript.txt

# Transcript and image → object description and bounding box
python bbox_from_vlm.py --text-file transcript.txt --image /path/to/frame.jpg --output bbox.json

# Audio file → action, object and attributes
python workflow.py --audio src/segment.wav --output command.json
```
