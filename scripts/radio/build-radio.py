#!/usr/bin/env python3
"""Fabrique les fichiers audio de Radio DPT.

- un extrait de 20 à 30 s par morceau qui a un son (champ « source »)
- pour chaque morceau diffusé, toutes les annonces « pub » mises en scène, tirées de
  radio-pubs.json (voix de synthèse variées, bruitages, musique de fond)
- les annonces de la station
- le fichier assets/data/radio.json lu par assets/js/radio.js

Prérequis : ffmpeg (avec rubberband), numpy, et Piper (pip install piper-tts)
avec les voix françaises suivantes, téléchargées depuis
https://huggingface.co/rhasspy/piper-voices (fichiers .onnx et .onnx.json) :
fr_FR-tom-medium, fr_FR-siwis-medium, fr_FR-upmc-medium.

Usage : python3 scripts/radio/build-radio.py --voices /dossier/des/voix
        [--only id1 id2]   ne refaire que ces morceaux
        [--missing]        ne fabriquer que ce qui manque (morceau ou scène ajoutés)
        [--no-pubs]        ne refaire que les extraits et radio.json
"""
import argparse
import json
import random
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).parent
CONFIG = HERE / "radio-config.json"
PUBS = HERE / "radio-pubs.json"
OUT = ROOT / "assets" / "audio" / "radio"
JINGLES = OUT / "jingles"
MANIFEST = ROOT / "assets" / "data" / "radio.json"
SR = 44100

# Voix disponibles : (fichier, numéro de locuteur)
VOICES = {
    "homme": [("fr_FR-tom-medium", None), ("fr_FR-upmc-medium", 1)],
    "femme": [("fr_FR-siwis-medium", None), ("fr_FR-upmc-medium", 0)],
}


def run(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True, capture_output=True, text=True,
    )
    return float(out.stdout.strip())


def read_wav(path):
    with wave.open(str(path), "rb") as wf:
        data = np.frombuffer(wf.readframes(wf.getnframes()), np.int16)
    return data.astype(np.float32) / 32768


def write_wav(path, mono):
    data = (np.clip(mono, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data.tobytes())


# --- Bruitages -------------------------------------------------------------------

def t_axis(length):
    return np.arange(int(length * SR)) / SR


def tone(freq, length, decay=3.0, harmonics=(1.0, 0.35, 0.12)):
    t = t_axis(length)
    sig = sum(a * np.sin(2 * np.pi * freq * (i + 1) * t) for i, a in enumerate(harmonics))
    return sig * np.exp(-decay * t) * np.minimum(1, t / 0.004)


def lowpass(x, n):
    return np.convolve(x, np.ones(n) / n, mode="same")


def sfx(name, rng):
    """Renvoie (signal, avance) : avance = durée du bruitage avant que la voix commence."""
    if name == "boum":
        t = t_axis(1.6)
        body = np.sin(2 * np.pi * (32 + 60 * np.exp(-t * 6)) * t) * np.exp(-t * 2.2)
        hit = lowpass(rng.standard_normal(len(t)), 30) * np.exp(-t * 14) * 2
        return (body + hit) * 0.9, 0.25
    if name == "swoosh":
        n = int(0.7 * SR)
        noise = rng.standard_normal(n)
        return (noise - lowpass(noise, 6)) * np.linspace(0, 1, n) ** 2 * 0.35, 0.55
    if name == "sonnerie":
        t = t_axis(1.1)
        ring = (np.sin(2 * np.pi * 440 * t) + 0.5 * np.sin(2 * np.pi * 480 * t)) * (np.sin(2 * np.pi * 20 * t) > 0)
        ring *= np.minimum(1, t / 0.01) * np.minimum(1, (t[-1] - t) / 0.02)
        sig = np.concatenate([ring, np.zeros(int(0.4 * SR)), ring]) * 0.25
        return sig, len(sig) / SR + 0.15
    if name == "decroche":
        t = t_axis(0.12)
        return lowpass(rng.standard_normal(len(t)), 4) * np.exp(-t * 60) * 0.8, 0.1
    if name == "bip-info":
        beep = tone(1046.5, 0.14, decay=4, harmonics=(1.0, 0.2))
        sig = np.zeros(int(0.75 * SR))
        for k in range(3):
            i = int(k * 0.22 * SR)
            sig[i:i + len(beep)] += beep * (0.35 if k < 2 else 0.45)
        return sig, 0.8
    if name == "caisse":
        t = t_axis(1.0)
        clack = lowpass(rng.standard_normal(len(t)), 3) * np.exp(-t * 40) * 0.6
        bell = (tone(2093, 1.0, decay=4) + tone(3136, 1.0, decay=5)) * 0.25
        bell = np.concatenate([np.zeros(int(0.08 * SR)), bell])[: len(t)]
        return clack + bell, 0.0
    if name == "ding":
        return (tone(880, 1.2, decay=3.2) + np.concatenate([np.zeros(int(0.08 * SR)), tone(1318.5, 1.12, decay=3.2)])) * 0.25, 0.15
    if name == "foule":
        t = t_axis(4.0)
        noise = rng.standard_normal(len(t))
        crowd = lowpass(noise, 12) - lowpass(noise, 80)
        crowd *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t) ** 2)
        crowd *= np.minimum(1, t / 0.6) * np.minimum(1, (t[-1] - t) / 1.5)
        return crowd * 0.5, 0.7
    if name == "gare":
        sig = np.zeros(int(2.2 * SR))
        for k, f in enumerate((523.25, 783.99, 1046.5, 659.25)):
            note = tone(f, 1.2, decay=3)
            i = int(k * 0.3 * SR)
            sig[i:i + len(note)] += note * 0.25
        return sig, 1.7
    if name == "coeur":
        sig = np.zeros(int(2.0 * SR))
        t = t_axis(0.2)
        beat = np.sin(2 * np.pi * (50 + 40 * np.exp(-t * 30)) * t) * np.exp(-t * 16)
        for at, g in ((0, 1.0), (0.25, 0.7), (0.9, 1.0), (1.15, 0.7)):
            i = int(at * SR)
            sig[i:i + len(beat)] += beat * g * 0.9
        return sig, 1.5
    if name == "laser":
        t = t_axis(0.35)
        zap = np.sin(2 * np.pi * (300 * t + 180 * (1 - np.exp(-t * 12)))) * np.exp(-t * 7) * 0.35
        return np.concatenate([zap, zap * 0.7]), 0.65
    raise ValueError(f"bruitage inconnu : {name}")


def bed(kind, total, rng):
    """Musique de fond sous la scène."""
    t = t_axis(total)
    if kind == "aucun":
        return np.zeros(len(t))
    fade = np.minimum(1, t / 0.4) * np.minimum(1, (t[-1] - t) / 0.6)
    if kind == "bande-annonce":
        drone = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((55, 1.0), (82.4, 0.6), (110, 0.3)))
        swell = 0.5 + 0.5 * np.sin(2 * np.pi * t / max(total, 1) * 0.5 - np.pi / 2)
        return drone * swell * fade * 0.12
    out = np.zeros(len(t))
    if kind == "teleachat":
        step, notes = 60 / 140 / 2, [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46]
        k, at = 0, 0.0
        while at < total:
            note = tone(notes[k % len(notes)], 0.2, decay=10, harmonics=(1.0, 0.0, 0.3, 0.0, 0.15))
            i = int(at * SR)
            out[i:i + len(note)] += note[: len(out) - i]
            k, at = k + 1, at + step
        return out * fade * 0.09
    if kind == "info":
        tick = tone(1500, 0.04, decay=60, harmonics=(1.0,))
        at = 0.8
        while at < total:
            i = int(at * SR)
            out[i:i + len(tick)] += tick[: len(out) - i]
            at += 0.5
        pad = sum(np.sin(2 * np.pi * f * t) for f in (196.0, 246.94, 293.66))
        return (out * 0.15 + pad * 0.03) * fade
    if kind == "suspense":
        pulse_t = t_axis(0.25)
        pulse = np.sin(2 * np.pi * 65.4 * pulse_t) * np.exp(-pulse_t * 12)
        at = 0.2
        while at < total - 0.3:
            i = int(at * SR)
            out[i:i + len(pulse)] += pulse[: len(out) - i]
            at += 0.4
        pad = sum(np.sin(2 * np.pi * f * t) for f in (130.81, 155.56, 185.0))
        return (out * 0.3 + pad * 0.025) * fade
    if kind == "nature":
        wind = lowpass(rng.standard_normal(len(t)), 60) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.2 * t))
        at = 0.6
        while at < total - 0.4:
            ct = t_axis(0.12)
            f0 = rng.uniform(2300, 3400)
            chirp = np.sin(2 * np.pi * (f0 * ct + 2500 * ct ** 2)) * np.sin(np.pi * ct / 0.12) ** 2
            i = int(at * SR)
            out[i:i + len(chirp)] += chirp[: len(out) - i]
            at += rng.choice([0.18, 0.9, 1.4])
        return (wind * 0.25 + out * 0.05) * fade
    # pop : nappe + kick doux au tempo 120
    pad = sum(np.sin(2 * np.pi * f * t + p) for f, p in ((220.0, 0), (277.18, 1), (329.63, 2)))
    kt = t_axis(0.18)
    kick = np.sin(2 * np.pi * (55 + 90 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 18)
    at = 0.5
    while at < total - 0.5:
        i = int(at * SR)
        out[i:i + len(kick)] += kick[: len(out) - i]
        at += 0.5
    return (pad * 0.035 + out * 0.2) * fade


# --- Voix ------------------------------------------------------------------------

FX = {
    # effet : (vitesse Piper, filtre ffmpeg, gain dB)
    "normal": (0.95, "highpass=f=90,equalizer=f=3000:t=q:w=1:g=3", 0),
    "grave": (1.12, "rubberband=pitch=0.78,highpass=f=40,equalizer=f=120:t=q:w=1:g=4,aecho=0.8:0.6:60|130:0.3|0.2", 1),
    "rapide": (0.72, "highpass=f=150", -3),
    "telephone": (0.95, "highpass=f=400,highpass=f=400,lowpass=f=3200,lowpass=f=3200,acompressor=threshold=-25dB:ratio=6", -2),
    "echo": (0.95, "highpass=f=90,aecho=0.8:0.8:180|360:0.45|0.25", 1),
    "murmure": (1.2, "highpass=f=250,aecho=0.8:0.5:40:0.3", -7),
    "aigu": (0.9, "rubberband=pitch=1.25", 0),
    "stade": (1.05, "rubberband=pitch=0.92,highpass=f=80,aecho=0.8:0.7:220|440:0.3|0.15", 2),
}


class Speaker:
    def __init__(self, voices_dir):
        from piper import PiperVoice
        self.dir = Path(voices_dir)
        self.cache = {}
        self.PiperVoice = PiperVoice

    def voice(self, name):
        if name not in self.cache:
            self.cache[name] = self.PiperVoice.load(str(self.dir / f"{name}.onnx"))
        return self.cache[name]

    def say(self, text, who, fx, tmp):
        from piper import SynthesisConfig
        name, speaker, pitch = who
        speed, chain, gain = FX[fx]
        if pitch != 1:
            chain = f"rubberband=pitch={pitch:.2f}," + chain
        raw = tmp / "line_raw.wav"
        with wave.open(str(raw), "wb") as wf:
            self.voice(name).synthesize_wav(text, wf, syn_config=SynthesisConfig(speaker_id=speaker, length_scale=speed))
        out = tmp / "line.wav"
        run("-i", str(raw), "-af",
            f"aresample={SR},{chain},acompressor=threshold=-20dB:ratio=3:attack=5:release=80,"
            f"loudnorm=I=-17:TP=-2,volume={gain}dB",
            "-ac", "1", "-ar", str(SR), str(out))
        return read_wav(out)


def make_scene(scene, spoken, dest, speaker, rng, tmp):
    cast = {
        "homme": rng.choice(VOICES["homme"]) + (1,),
        "femme": rng.choice(VOICES["femme"]) + (1,),
    }
    # l'auditeur au téléphone : une des voix, un peu plus grave ou plus aiguë à chaque fois
    cast["auditeur"] = rng.choice(VOICES["homme"] + VOICES["femme"]) + (rng.choice([0.86, 0.92, 1.1, 1.18]),)
    nprng = np.random.default_rng(rng.randrange(1 << 30))
    voice_track, fx_track = [], []
    at = 0.2
    for line in scene["lignes"]:
        at += float(line.get("pause", 0))
        if line.get("sfx"):
            sig, lead = sfx(line["sfx"], nprng)
            fx_track.append((at, sig))
            at += lead
        text = line["texte"].replace("{titre}", spoken)
        who = cast.get(line["role"]) or (line["role"], None, 1)
        speech = speaker.say(text, who, line.get("fx", "normal"), tmp)
        voice_track.append((at, speech))
        at += len(speech) / SR
    total = at + 0.9
    mix = np.zeros(int(total * SR) + SR * 4)
    for start, sig in fx_track + voice_track:
        i = int(start * SR)
        mix[i:i + len(sig)] += sig[: len(mix) - i]
    # « bling » final de la station
    end, _ = sfx("ding", nprng)
    i = int((total - 0.8) * SR)
    mix[i:i + len(end)] += end[: len(mix) - i] * 0.7
    total += 0.5
    mix = mix[: int(total * SR)]
    mix += bed(scene.get("fond", "pop"), total, nprng)
    raw = tmp / "scene.wav"
    write_wav(raw, mix / max(1.0, np.abs(mix).max() / 0.95))
    run("-i", str(raw), "-af", f"afade=t=out:st={total - 0.3:.2f}:d=0.3,loudnorm=I=-14:TP=-1.5",
        "-ar", str(SR), "-ac", "1", "-b:a", "96k", str(dest))


def make_extract(src, dest, start, length):
    run("-ss", f"{start}", "-t", f"{length}", "-i", str(src), "-vn", "-af",
        f"afade=t=in:d=0.3,afade=t=out:st={max(0, length - 1.6):.2f}:d=1.6,loudnorm=I=-14:TP=-1.5",
        "-ar", str(SR), "-ac", "2", "-b:a", "128k", str(dest))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voices", help="dossier contenant les voix Piper (.onnx + .onnx.json)")
    ap.add_argument("--only", nargs="*", help="ne refaire que ces morceaux (id)")
    ap.add_argument("--no-pubs", action="store_true", help="ne pas refaire les annonces")
    ap.add_argument("--missing", action="store_true", help="ne fabriquer que les annonces qui n'existent pas encore")
    args = ap.parse_args()

    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    pubs = json.loads(PUBS.read_text(encoding="utf-8"))
    JINGLES.mkdir(parents=True, exist_ok=True)
    speaker = None if args.no_pubs else Speaker(args.voices)

    manifest = {"station": cfg["station"], "idents": [], "tracks": []}
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        for st in pubs["stations"]:
            dest = JINGLES / f"{st['id']}.mp3"
            if speaker and not args.only and not (args.missing and dest.exists()):
                make_scene(st, "", dest, speaker, random.Random(st["id"]), tmp)
                print("ok", st["id"])
            manifest["idents"].append(f"assets/audio/radio/jingles/{st['id']}.mp3")

        for tr in cfg["tracks"]:
            if not tr.get("source"):
                continue  # pas encore de son pour ce morceau : pas diffusé
            todo = not args.only or tr["id"] in args.only
            names = []
            for scene in pubs["scenes"]:
                name = f"{tr['id']}--{scene['id']}.mp3"
                if speaker and todo and not (args.missing and (JINGLES / name).exists()):
                    make_scene(scene, tr["spoken"], JINGLES / name, speaker, random.Random(name), tmp)
                if (JINGLES / name).exists():
                    names.append(f"assets/audio/radio/jingles/{name}")
            if speaker and todo:
                print("ok annonces", tr["id"])

            src = Path(tr["source"])
            if not src.is_absolute():
                src = ROOT / src
            extract = OUT / f"{tr['id']}.mp3"
            if todo and not (args.missing and extract.exists()):
                start = float(tr.get("start", 0))
                length = float(tr.get("duration", min(30.0, duration(src) - start)))
                make_extract(src, extract, start, length)
                print("ok extrait", tr["id"])
            manifest["tracks"].append({
                "id": tr["id"],
                "jingles": names,
                "extract": f"assets/audio/radio/{tr['id']}.mp3",
            })
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("manifest", MANIFEST)


if __name__ == "__main__":
    main()
