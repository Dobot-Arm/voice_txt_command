# Open-Vocabulary Real-Time Object Tracker

End-to-end voice-guided object tracking system.
Voice input → ASR → NLP → Open-vocabulary detection → Real-time tracking.

## Architecture
```
Voice Input (socket audio stream)
    ↓ High-pass filter + VAD
    ↓ Whisper ASR (~50ms)
    ↓ spaCy NLP (~3ms)
    ↓ "brown cup"
C++ main process (KCF tracker, ~3ms/frame)
    ↕ pipe + shared memory
Python subprocess (Grounding DINO, ~70ms async)
```

## Directory Structure
```
├── kcf_main.cpp              # C++ KCF tracker
├── gdino_pipe_server.py      # Grounding DINO detection server
├── voice_input.py            # Voice input: ASR + VAD + NLP
├── requirements.txt          # Python dependencies
├── setup.sh                  # One-click install
├── run.sh                    # Launch tracker
└── models/                   # Created by setup.sh
    ├── bert-base-uncased/    # BERT (~420MB)
    ├── groundingdino_swinb_cogcoor.pth  # GDino (~895MB)
    └── GroundingDINO_SwinB.cfg.py
```

## Quick Start
```bash
# Run from this directory
cd ovot

# 1. Setup (one-time)
bash setup.sh

# 2. Run with a single-word text query (see current limitations below)
bash run.sh --video /absolute/path/input.mp4 --query "cup"
```

## Demo

Tracking "brown cup" on 640p video (RTX 5090):

https://github.com/Liiizhen/voice_txt_command/raw/main/ovot/demo_brown_cup_640p.mp4

## Performance (RTX 5090)

| Resolution | KCF Tracker | Grounding DINO (async) | Skip |
|-----------|------------|----------------------|------|
| 640p | ~3ms/frame | ~70ms | 0 |
| 1080p | ~3ms/frame | ~70ms | ~4% |

## Source and current limitations

Imported from `main` / `open-vocabulary-object-tracking` at `6719aae`.
This directory preserves that implementation; the reorganization does not change tracking behavior.

- Run `setup.sh` and `run.sh` from `ovot/`; models and the compiled tracker live here.
- `run.sh` accepts video-file input and a fixed text query. It does not implement `--voice`.
- `voice_input.py` is a separate module, not wired into the C++ launcher. Its listener imports `asr_whisper`, which is absent from this baseline.
- The baseline pipe protocol cannot parse multiword queries such as `brown cup`; the `feature/live-tracker` branch contains a protocol fix and camera support.
- README latency figures are historical component measurements, not a newly verified end-to-end benchmark.

The camera implementation remains on [feature/live-tracker](https://github.com/Liiizhen/voice_txt_command/tree/feature/live-tracker). Its Python camera path uses asynchronous detection and motion prediction; its file path uses C++ KCF.
