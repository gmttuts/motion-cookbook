"""Writes the song of entries/lyric-video: a made-up lullaby at 80 BPM, synthesised here, no samples and no recordings.
Run: python3 -I tools/lyric-demo-audio.py out.wav   then encode: ffmpeg -i out.wav -b:a 160k lyric-video-song.mp3
The lead plays one note per sung syllable, at the times the demo's LINES use."""
import math, random, struct, sys, wave
SR, BEAT, LEN = 44100, 0.75, 16.5
N = int(SR * LEN); L = [0.0] * N; R = [0.0] * N
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(at, dur, m, gain, partials, attack=0.01, decay=3.0, pan=0.0, vib=0.0):
    a = int(at * SR); n = int(dur * SR); w = 2 * math.pi * f(m)
    for i in range(min(n, N - a)):
        t = i / SR; env = min(1, t / attack) * math.exp(-decay * t) * min(1, (n - i) / (0.06 * SR))
        ph = w * t + (vib * math.sin(2 * math.pi * 5.2 * t) * min(1, t / 0.4) if vib else 0)
        s = gain * env * sum(g * math.sin(k * ph) for k, g in partials)
        L[a + i] += s * (1 - pan) ; R[a + i] += s * (1 + pan)
PAD, PLUCK, LEAD, BASS = [(1, 1), (2, .25), (3, .08)], [(1, 1), (2, .5), (3, .22), (4, .1)], [(1, 1), (2, .32), (3, .16), (5, .04)], [(1, 1), (2, .3)]
CH = [(45, [57, 60, 64]), (45, [57, 60, 64]), (41, [53, 57, 60]), (48, [55, 60, 64]), (43, [55, 59, 62]), (48, [55, 60, 64])]
MEL = [[69, 72, 76, 74, 72], [69, 72, 77, 76, 72], [67, 72, 76, 79, 76], [74, 74, 76, 74, 71]]
AT = [0, .5, 1, 2, 3]  # beats of the five syllables in a bar
for b, (bass, tri) in enumerate(CH):
    t0 = b * 4 * BEAT; ln = min(4 * BEAT, LEN - t0); last = b == 5
    for j, m in enumerate(tri): note(t0, ln, m, .045, PAD, .35, .25, (-.4, 0, .4)[j])
    note(t0, min(2 * BEAT, ln), bass, .16, BASS, .02, 1.2)
    if not last: note(t0 + 2 * BEAT, 2 * BEAT, bass + 7 if b != 3 else bass, .11, BASS, .02, 1.4)
    arp = [tri[0], tri[1], tri[2], tri[1] + 12, tri[2], tri[1], tri[2], tri[0] + 12]
    for k, m in enumerate(arp[: 3 if last else 8]): note(t0 + k * BEAT / 2, 1.1, m, .075, PLUCK, .004, 4.2, .35 if k % 2 else -.35)
for i, bar in enumerate(MEL):
    for k, m in enumerate(bar):
        nxt = AT[k + 1] if k < 4 else 3.9
        note((i + 1) * 4 * BEAT + AT[k] * BEAT, (nxt - AT[k]) * BEAT + .05, m, .17, LEAD, .025, .9, 0, .12)
note(15, 1.5, 72, .15, LEAD, .03, 1.1, 0, .12)
rnd = random.Random(7)
for beat in range(4, 20):  # soft kick on 1 and 3, a brush on 2 and 4
    a = int(beat * BEAT * SR); hit = beat % 2 == 0; prev = 0
    for i in range(int((.22 if hit else .09) * SR)):
        t = i / SR
        if hit: s = .22 * math.exp(-16 * t) * math.sin(2 * math.pi * (48 * t + 3.2 * (1 - math.exp(-28 * t))))
        else: x = rnd.uniform(-1, 1); s = .035 * math.exp(-42 * t) * (x - prev); prev = x
        L[a + i] += s; R[a + i] += s
for d, g in ((.29, .22), (.47, .14), (.71, .08)):  # a small room
    k = int(d * SR)
    for i in range(N - 1, k, -1): L[i] += g * R[i - k]; R[i] += g * L[i - k]
peak = max(max(map(abs, L)), max(map(abs, R))); fade = int(.9 * SR)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    out = bytearray()
    for i in range(N):
        g = .72 / peak * min(1, (N - i) / fade)
        out += struct.pack("<hh", int(L[i] * g * 32767), int(R[i] * g * 32767))
    w.writeframes(bytes(out))
