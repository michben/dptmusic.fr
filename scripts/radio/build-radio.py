#!/usr/bin/env python3
"""Fabrique les fichiers audio de Radio DPT.

- un extrait de 20 à 30 s par morceau (tiré du mini clip ou d'un autre fichier)
- un jingle « pub radio » par morceau (voix de synthèse + petit habillage musical)
- un jingle d'accueil de la station
- le fichier assets/data/radio.json lu par assets/js/radio.js

Prérequis : ffmpeg, numpy, et Piper (pip install piper-tts) avec la voix
française indiquée dans radio-config.json, téléchargée depuis
https://huggingface.co/rhasspy/piper-voices (fichiers .onnx et .onnx.json).

Usage : python3 scripts/radio/build-radio.py --voices /dossier/des/voix
"""
import argparse
import json
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
CONFIG = Path(__file__).with_name("radio-config.json")
OUT = ROOT / "assets" / "audio" / "radio"
MANIFEST = ROOT / "assets" / "data" / "radio.json"
SR = 44100


def run(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True, capture_output=True, text=True,
    )
    return float(out.stdout.strip())


# --- Habillage musical du jingle ------------------------------------------------

def tone(freq, length, decay=3.0, harmonics=(1.0, 0.35, 0.12)):
    t = np.arange(int(length * SR)) / SR
    sig = sum(a * np.sin(2 * np.pi * freq * (i + 1) * t) for i, a in enumerate(harmonics))
    env = np.exp(-decay * t) * np.minimum(1, t / 0.004)
    return sig * env


def place(buf, sig, at):
    i = int(at * SR)
    end = min(len(buf), i + len(sig))
    buf[i:end] += sig[: end - i]


def jingle_bed(voice_len):
    """Petit « swoosh » + arpège en ouverture, nappe douce sous la voix, « bling » final."""
    total = 0.9 + voice_len + 1.2
    buf = np.zeros(int(total * SR))
    rng = np.random.default_rng(26)

    # Swoosh montant (bruit filtré de plus en plus aigu)
    n = int(0.7 * SR)
    noise = rng.standard_normal(n)
    smooth = np.convolve(noise, np.ones(6) / 6, mode="same")
    swoosh = (noise - smooth) * np.linspace(0, 1, n) ** 2 * 0.18
    place(buf, swoosh, 0.0)

    # Arpège d'ouverture (la majeur) puis accord tenu léger
    notes = [440.0, 554.37, 659.25, 880.0]
    for k, f in enumerate(notes):
        place(buf, tone(f, 1.6, decay=2.6) * 0.22, 0.55 + k * 0.09)

    # Nappe sous la voix
    t = np.arange(int((voice_len + 0.6) * SR)) / SR
    pad = sum(np.sin(2 * np.pi * f * t + p) for f, p in ((220.0, 0), (277.18, 1), (329.63, 2)))
    env = np.minimum(1, t / 0.4) * np.minimum(1, (t[-1] - t) / 0.5)
    place(buf, pad * env * 0.035, 0.9)

    # Pulsation discrète (kick doux) au tempo 120
    kick_t = np.arange(int(0.18 * SR)) / SR
    kick = np.sin(2 * np.pi * (55 + 90 * np.exp(-kick_t * 30)) * kick_t) * np.exp(-kick_t * 18) * 0.25
    beat = 0.9
    while beat < 0.9 + voice_len:
        place(buf, kick, beat)
        beat += 0.5

    # « Bling » final
    end = 0.9 + voice_len + 0.1
    for k, f in enumerate([880.0, 1318.5]):
        place(buf, tone(f, 1.1, decay=3.2) * 0.2, end + k * 0.08)

    buf /= max(1e-9, np.abs(buf).max()) / 0.8
    return buf, total


def write_wav(path, mono):
    data = (np.clip(mono, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data.tobytes())


def make_jingle(voice, text, dest, tmp):
    from piper import SynthesisConfig

    raw = tmp / "voice_raw.wav"
    with wave.open(str(raw), "wb") as wf:
        voice.synthesize_wav(text, wf, syn_config=SynthesisConfig(length_scale=0.92))
    # Voix « radio » : coupe le grave, compression, petite présence
    vox = tmp / "voice.wav"
    run("-i", str(raw), "-af",
        "highpass=f=90,equalizer=f=3000:t=q:w=1:g=3,acompressor=threshold=-20dB:ratio=4:attack=5:release=80,"
        "aresample=44100,loudnorm=I=-16:TP=-2",
        "-ac", "1", str(vox))
    bed, total = jingle_bed(duration(vox))
    bed_wav = tmp / "bed.wav"
    write_wav(bed_wav, bed)
    run("-i", str(bed_wav), "-i", str(vox), "-filter_complex",
        "[1:a]adelay=900|900,apad[v];"
        "[0:a]volume=0.55[b];"
        "[b][v]amix=inputs=2:duration=first:normalize=0,"
        f"atrim=0:{total:.2f},afade=t=out:st={total - 0.4:.2f}:d=0.4,loudnorm=I=-14:TP=-1.5",
        "-ar", str(SR), "-ac", "2", "-b:a", "128k", str(dest))


def make_extract(src, dest, start, length):
    run("-ss", f"{start}", "-t", f"{length}", "-i", str(src), "-vn", "-af",
        f"afade=t=in:d=0.3,afade=t=out:st={max(0, length - 1.6):.2f}:d=1.6,loudnorm=I=-14:TP=-1.5",
        "-ar", str(SR), "-ac", "2", "-b:a", "128k", str(dest))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voices", required=True, help="dossier contenant la voix Piper (.onnx + .onnx.json)")
    ap.add_argument("--only", nargs="*", help="ne refaire que ces morceaux (id)")
    args = ap.parse_args()

    from piper import PiperVoice

    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    voice = PiperVoice.load(str(Path(args.voices) / f"{cfg['voice']}.onnx"))
    (OUT / "jingles").mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        if not args.only:
            make_jingle(voice, cfg["ident"], OUT / "jingles" / "station.mp3", tmp)
        manifest = {"station": cfg["station"], "ident": "assets/audio/radio/jingles/station.mp3", "tracks": []}
        for tr in cfg["tracks"]:
            if not tr.get("source"):
                continue  # pas encore de son pour ce morceau
            src = Path(tr["source"])
            if not src.is_absolute():
                src = ROOT / src
            extract = OUT / f"{tr['id']}.mp3"
            jingle = OUT / "jingles" / f"{tr['id']}.mp3"
            if not args.only or tr["id"] in args.only:
                start = float(tr.get("start", 0))
                length = float(tr.get("duration", min(30.0, duration(src) - start)))
                make_extract(src, extract, start, length)
                make_jingle(voice, cfg["jingle"].format(spoken=tr["spoken"]), jingle, tmp)
                print("ok", tr["id"])
            manifest["tracks"].append({
                "id": tr["id"],
                "jingle": f"assets/audio/radio/jingles/{tr['id']}.mp3",
                "extract": f"assets/audio/radio/{tr['id']}.mp3",
            })
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("manifest", MANIFEST)


if __name__ == "__main__":
    main()
