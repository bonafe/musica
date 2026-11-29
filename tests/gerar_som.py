#!/usr/bin/env python3
"""Grava o WAV que o Chrome headless usa como microfone falso: a 5ª corda (Lá, 110 Hz) 15 cents baixa.

    tests/gerar_som.py destino.wav
"""
import math
import struct
import sys
import wave

TAXA = 48000
FREQUENCIA = 110 * 2 ** (-15 / 1200)
HARMONICOS = [1.0, 0.6, 0.3, 0.15]

with wave.open(sys.argv[1], "wb") as arquivo:
    arquivo.setnchannels(1)
    arquivo.setsampwidth(2)
    arquivo.setframerate(TAXA)
    amostras = (
        sum(a * math.sin(2 * math.pi * FREQUENCIA * (h + 1) * i / TAXA) for h, a in enumerate(HARMONICOS))
        for i in range(TAXA * 10)
    )
    arquivo.writeframes(b"".join(struct.pack("<h", int(a * 6000)) for a in amostras))
