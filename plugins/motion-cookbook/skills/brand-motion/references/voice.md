# A spoken voice

Read this only when the person wants a voice, or when you are about to ask. Tools, licences and prices were read on their own pages on 25 December 2026. They change: look again before a paid or commercial film.

## 1. Ask first

**Make no voice, install nothing and call no service before the person has chosen.** Ask in the same message as the other questions, never as a stop of its own, in their language and in plain words:

> Should the film have a voice?
> 1. **No voice:** words on screen, music and sounds.
> 2. **A free voice on your computer:** no account, no cost, the text stays with you. The first time it downloads up to about 1 GB.
> 3. **A voice through an online service (API):** often more expressive. You need your own account and key, it may cost money, and the text is sent to that service.
> 4. **Your own recording,** or someone's who agrees to it.

Recommend one and say why in one sentence: a voice for explainers and stories that need whole sentences; no voice when the film is short, plays in a feed or lives from the picture. Skip what is already answered: "with a voice" leaves 2, 3 and 4 open; "with ElevenLabs" leaves only the voice itself; "I will not pay" leaves 1, 2 and 4.

- **Asked for no questions?** No voice, and say in one line that one can be added. If a voice was requested but not which kind, take 2: Heart for English, Trúc Ly for Vietnamese, named among your assumptions. If the tool is not on the computer yet, do not stop: write the script, time the film with the speeds of part 4, and ask for the download at the end.
- **After 2 or 3, ask only for what is missing:** language, a woman's or a man's voice, region for Vietnamese (North, Central, South), and whether the film is commercial. Adverts, client work, a company's own film and videos that earn money are commercial.
- **Before a download,** say what, from where and how big (part 2), and wait for the yes. Put it into the same message as the questions about the voice.

## 2. Free, on the computer

All of these allow commercial use of the sound, by their own pages.

| Language | Take | Why, and what to know |
|---|---|---|
| English | **[Kokoro](https://github.com/hexgrad/kokoro)** (Apache-2.0) | Small and quick, fixed voices. About 0.4 GB. **Default: `af_heart`** (Heart, a woman, American), chosen by ear and graded highest by the makers; `af_bella` is next, their men's voices reach C+ at best. In a HyperFrames project: `npx hyperframes tts`, as below |
| Vietnamese, also with English words in it | **[VieNeu-TTS v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS)** (Apache-2.0) | **Default: `Trúc Ly`** (a woman, Northern, natural), chosen by ear. About 0.7 GB with its codec. More than 20 voices from three regions, runs without a graphics card. The makers state that the speakers of the built-in voices agreed. Its version 4 exists only as an online service. Whole English sentences come out with mistakes: take Kokoro for those |
| Vietnamese, second choice | **[ZeroTTS](https://github.com/zeroweight-ai/ZeroTTS)** (MIT) | Eight voices, about 900 MB. Young project. Its page does not say who the voices belong to |
| Both, or one voice in many languages | **[VoxCPM2](https://github.com/OpenBMB/VoxCPM)** (Apache-2.0) | 30 languages; heavy: 5 GB to download, about 8 GB of graphics memory. If the computer cannot, take one fitting voice per language and say that they are two |

Voices of VieNeu to start from (F woman, M man), as its version 3 lists them:

- **North:** Trúc Ly, Ngọc Huyền, Mai Anh (F, news), Ngọc Linh (F, stories); Hải Đăng, Phạm Tuyên, Minh Đức (M, news), Thiện Minh (M, stories)
- **Central:** Ngọc Trân (F), Quang Sơn (M)
- **South:** Thùy Dung (F, news), Thục Đoan (F, stories); Adam, Minh Triết (M, news), Thái Sơn (M, stories)

The commands ran on a Mac with an M4 chip on 25 December 2026: about one second for a sentence. Windows and Linux were not tried. Install only the engine that you need; the software adds up to 0.6 GB to the voices.

```bash
# Kokoro needs Python 3.10 to 3.13; uv fetches a fitting one
uv venv --python 3.12 .voice && uv pip install --python .voice kokoro-onnx vieneu soundfile
mkdir -p voice/en voice/vi && source .voice/bin/activate
# English, one sentence; HyperFrames fetches the Kokoro model itself but must be told which Python to use
HYPERFRAMES_PYTHON="$PWD/.voice/bin/python" npx hyperframes tts "One sentence." --voice af_heart -o voice/en/01.wav
```

```python
# Vietnamese, one file per sentence; list_preset_voices() shows the names in your version
from vieneu import Vieneu
tts = Vieneu()
for i, line in enumerate(open("voice.vi.txt", encoding="utf-8").read().split("\n"), 1):
    if line.strip(): tts.save(tts.infer(line, voice="Trúc Ly"), f"voice/vi/{i:02d}.wav")
```

**Free to download is not free to use.** Read the licence of the *weights*, not only of the program:

- Not for commercial films: OmniVoice (the default inside VoiceStudio), F5-TTS and its Vietnamese versions, viXTTS, Viterbox, ZipVoice Vietnamese, Meta's MMS.
- [VoiceStudio](https://github.com/debpalash/VoiceStudio): the program is free without an account, also for paid work, and states no limit on use; the paid Pro edition adds more devices and a licence for its code. Neither changes the licence of the voices inside. For commercial work choose VoxCPM2 in its Model Manager, not the default. If the computer is too weak for that, use VieNeu or Kokoro without it.
- Piper: of its Vietnamese voices only `vais1000-medium` has data that allows commercial use.
- `edge-tts` borrows the voices of Microsoft's browser without a contract. Do not use it for work that is published; Azure sells the same voices.

## 3. Through a service

| Service | Vietnamese | Cost | Know |
|---|---|---|---|
| **ElevenLabs** | v4, v3, Flash v2.5; not Multilingual v2 | $0.04–0.08 per 1,000 characters | The free plan is reported not to allow commercial use: check their help page |
| **Google Gemini TTS** | Yes | Free tier; paid about $0.0135 a minute, double from 1 January 2027 | In the free tier Google may use your text to improve its products |
| **Google Cloud, Chirp 3 HD** | Yes | 1 million characters a month free, then $30 per million | Billing must be switched on; no custom pronunciation in Vietnamese |
| **Microsoft Azure** | HoaiMy, NamMinh and others | 0.5 million characters a month free | Needs an account |
| **OpenAI** | Yes, but voices are made for English | See their price page | You must tell listeners that the voice is made by AI |

FPT.AI, Vbee and Viettel offer Vietnamese voices too; their prices were not public or could not be read.

- **The key stays with the person.** They set it themselves as an environment variable (`ELEVENLABS_API_KEY`, `GEMINI_API_KEY` …). Never ask for it in the chat, never write it into a file of the project. If they paste one, do not use it: say that it should be replaced, and how to set the new one. Read the service's own page for the call; it changes.
- **Say the cost before the first call.** A minute of speech is about 800 to 1,000 characters, and three or four attempts are normal.
- Make one sentence first, let them hear it, then the rest. Never switch from a free voice to a paid one without asking.

## 4. Make it

Working advice, not from the study.

1. **Write for the ear:** one thought a sentence, read aloud once. About 2.3 words a second in English, 4 syllables a second in Vietnamese, Trúc Ly about 5 *(from use)*; count a third of a second between sentences.
2. **Spell out what a machine reads wrongly:** numbers, dates, units, abbreviations, foreign names. Keep that in `voice.vi.txt` or `voice.en.txt`; captions keep the normal spelling. Save Vietnamese as composed Unicode (NFC).
3. **Offer two or three voices** on the film's hardest sentence, with a name, a number and an English word in it. The first of them is the default: Heart for English, Trúc Ly for Vietnamese, unless the person wants a man's voice or another region. The person chooses by ear. You cannot hear: never call a voice natural.
4. **One file per sentence.** Its length (`ffprobe -v error -show_entries format=duration -of csv=p=0 voice/vi/01.wav`) gives every start time exactly, and one sentence can be made again without touching the rest.
5. **The voice sets the time.** Lay the sentences out with their pauses, then set the pictures to them. Two languages are two sets of times: let the pictures read their times from a table, one for each language. If it is too long, cut words; do not speed it up by more than about 5 %.
6. **Music and effects step back** under the voice and return in the pauses. Lower them until every sentence stands at least 10 dB above them, measured sentence by sentence; clicks and whooshes are what gets too close *(from use)*. Measure the whole as part 7 of `references/craft.md` says.
7. **Captions, always,** and the film must still be understood without sound. The captions now hold the sentences, so large words on the picture shrink to a number or a key word. Look at every caption with a cursor or a button near it: it must not cover what is pressed *(from use)*.
8. **Check the words:** let a speech-to-text tool that knows the language write the voice down and compare it with the script, or ask the person to listen to all of it. Names and tones in Vietnamese are where it goes wrong.

## 5. Whose voice

- **Copy a voice only with the consent of the person it belongs to,** in writing for a commercial film. Never a well-known person, a voice taken from a video, or another service's voice. That includes choosing or designing one to sound like a known person; a manner is fine ("warm, clear, like a news reader").
- Do not present a made voice as a real customer, employee or expert.
- Some places require a label. In Vietnam sound that imitates a real person must carry one (Law 134/2025/QH15). A plain line such as "Voice made with AI" is the safe choice; ask before leaving it out.
- Write in `CREDITS.md`: tool and version, voice, licence, date.
