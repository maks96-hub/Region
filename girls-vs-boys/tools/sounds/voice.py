"""Записывает реплики диктора в public/sounds/voice_*.mp3.

Голос синтезирует открытая модель Kokoro-82M (лицензия Apache 2.0) прямо на компьютере. Нужны ffmpeg и
    pip install kokoro-onnx soundfile
и два файла модели, kokoro-v1.0.onnx и voices-v1.0.bin (https://github.com/thewh1teagle/kokoro-onnx, раздел Releases).

    python tools/sounds/voice.py папка_с_моделью [реплика ...]
"""
import pathlib, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro

# имена реплик те же, что в src/audio/names.ts. Второе число — скорость речи
LINES = {
    'intro': ('Girls, versus boys!', 0.95), 'next': ('Next round!', 0.95), 'n3': ('Three!', 0.95), 'n2': ('Two!', 0.95), 'n1': ('One!', 0.95), 'go': ('Go!', 0.85),
    'girls_lead': ('Girls take the lead!', 1.05), 'boys_lead': ('Boys take the lead!', 1.05), 'girls_push': ('Girls, push back!', 1.0), 'boys_push': ('Boys, push back!', 1.0),
    'legend': ('Legendary gift!', 0.95), 'overtime': ('Overtime! First gift wins!', 1.0), 'girls_win': ('Girls win!', 0.85), 'boys_win': ('Boys win!', 0.85), 'draw': ("It's a draw!", 0.9),
}
VOICE, DEEPER = 'am_fenrir', 0.94
# ведущий на арене: ниже и плотнее живого голоса, разборчивая середина, короткое эхо зала
CHAIN = ('asetrate={rate},aresample=44100,highpass=f=110,equalizer=f=260:t=q:w=1:g=2,equalizer=f=3000:t=q:w=0.9:g=5,'
         'acompressor=threshold=0.09:ratio=5:attack=3:release=90:makeup=3,apad=pad_dur=0.45,aecho=0.95:0.8:55|118|190:0.2|0.13|0.07,alimiter=limit=0.89:level=disabled')


def ffmpeg(x, rate, *out):
    return subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', *out], input=x.astype('f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout


root = pathlib.Path(__file__).resolve().parents[2] / 'public/sounds'
model = pathlib.Path(sys.argv[1]); only = sys.argv[2:]
tts = Kokoro(str(model / 'kokoro-v1.0.onnx'), str(model / 'voices-v1.0.bin'))
for name, (text, speed) in LINES.items():
    if only and name not in only:
        continue
    x, rate = tts.create(text, voice=VOICE, speed=speed, lang='en-us')
    loud = np.flatnonzero(np.abs(x) > 0.02); x = x[max(0, loud[0] - 200):loud[-1] + 1200]; x = x / np.abs(x).max() * 0.9
    y = np.frombuffer(ffmpeg(x, rate, '-af', CHAIN.format(rate=round(rate * DEEPER)), '-f', 'f32le', '-'), 'f4')
    ffmpeg(y / np.abs(y).max() * 0.92, 44100, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '4', str(root / f'voice_{name}.mp3'))
    print(name.ljust(12), text)
