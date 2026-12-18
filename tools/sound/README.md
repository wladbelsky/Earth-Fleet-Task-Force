# The game's own sound: how it is made

Everything that made the music, the radio chatter and the voices in `assets/audio/` (the user, 2026-12-18: so that somebody else, or
another PC, can add to it). The work was done on the RTX 5080 PC in a folder of its own, `D:\ace_step`; **this folder mirrors that one**
(the same names, the same subfolders), and the scripts still name it — copy `tools/sound/*` into `D:\ace_step` on the new PC, or change the
paths (below). The detailed notes, in Russian, as they were kept during the work: [WORKFLOW.ru.md](WORKFLOW.ru.md).

## Rules
- **No copyrighted track goes into a model.** A variation (ACE-Step's `cover`) is only ever of a track of ours. Examples the user likes are
  described in words in a prompt. The CLAP and aesthetics models only *measure* tracks.
- **No real person's voice is cloned.** Every voice of the cast was designed by the TTS model itself from a description, one take kept, and
  that take of the model's own is what is cloned (`tts_cast/*.wav`, `tts_cast/cast.json`).
- Models only under licences that allow the result to be used: ACE-Step 1.5 (MIT), Ming-3.0-tts (MIT). Not MusicGen, not YuE.
- The real voices of the chatter: NASA's tapes (public domain, from archive.org) and the UWB-ATCC corpus (CC BY-NC-SA 4.0 — so the radio
  packs are too; README.md's Licence says so). Looked at and not usable: LiveATC, ATCOSIM, ATCO2, the FAA's recordings.
- **`proxy.env`** (`ADDR`, `PORT`, `USER`, `PASS` of a SOCKS5 proxy, used by `ia.sh` for archive.org only) is never committed; it is not here.
- The user listens and chooses: nothing goes into the game that the user has not heard (samples always through the radio's filter, numbered).

## What is not here, and why
| what | where it was | size | without it |
|---|---|---|---|
| the models (`hf/`: Ming-3.0-tts, Whisper small.en, wav2vec2 CTC, CLAP, audiobox-aesthetics) | `D:\ace_step\hf` | 9 GB | download again (below) |
| ACE-Step 1.5 portable (`app/`, its Python and checkpoints) | `D:\ace_step\app` | ~20 GB | download again |
| the generated music (`gen/*.flac`) | `D:\ace_step\gen` | 8.8 GB | only the chosen ones matter, and they are in `assets/audio` already |
| the real voices cut into phrases (`seg/`, `atc_*.npz`) | `D:\ace_step\seg` | 3.5 GB | `seg.py` / `atc2.py` again from the tapes and the corpus |
| our voices' phrases (`tts_cast/out`, `tts_cast/aired`) and the packs' sources (`out/packs/*.wav`) | `D:\ace_step` | 1 GB | see "Adding lines" |

## A new PC
1. **Python**: the one inside ACE-Step 1.5's portable package (`app/python_embeded/python.exe`, torch 2.7.1+cu128). Run everything with
   `PYTHONIOENCODING=utf-8`. Ming-3.0-tts wants **transformers 4.46.3** (on 4.57 it loops nonsense): its own copies in `pylib_ming_tf`
   (transformers 4.46.3, tokenizers 0.20.3, accelerate 1.3.0, diffusers 0.33.0, installed with `pip install --target`), and what it lacks
   (x_transformers, onnxruntime, inflect) in `pylib_ming`; the scripts put them on `sys.path` themselves. ACE-Step is not affected.
2. **ffmpeg**: `pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe` (pip's `imageio-ffmpeg`, installed with `--target pytools`).
3. **The models** (`hf.py repo dest | get.sh` lists and fetches a Hugging Face repo; the user asks downloads to be limited to 6 MB/s):
   - ACE-Step 1.5 portable: github.com/ace-step/ACE-Step-1.5 → `app/`; its checkpoints `acestep-v15-xl-sft` (the music), `acestep-v15-turbo`,
     the 5 Hz LM, Qwen3-Embedding-0.6B, the VAE (huggingface.co/ACE-Step) → `app/checkpoints/`;
   - Ming-3.0-tts: the code `git clone https://github.com/inclusionAI/Ming-3.0-tts ming` (used at c88c023), the weights
     `inclusionAI/Ming-3.0-tts-0.5B` → `hf/ming-3.0-tts-0.5b`;
   - Whisper `openai/whisper-small.en` → `hf/whisper` (hears every phrase again);
   - `facebook/wav2vec2-large-960h-lv60-self` → `hf/ctc` (the air traffic corpus's words found in the sound);
   - CLAP: **not** the Hub's `laion/larger_clap_music` (an untrained model, every bias zero) — LAION's own checkpoint `music.pt` →
     `hf/laion_orig/`, converted by `clapconv.py` → `hf/clap_fixed`;
   - Meta's audiobox-aesthetics → `hf/aes` (its library in `pylib_aes`).
4. **The paths**: the scripts name `D:/ace_step/…` and, in `master.py` and `mktracks.py`, the game's checkout
   (`C:/Users/wladbelsky/Desktop/Earth-Fleet-Task-Force/`). Elsewhere, replace both, e.g.
   `grep -rl "D:/ace_step" . | xargs sed -i 's#D:/ace_step#E:/sound#g'`.

## The music (ACE-Step 1.5 XL-SFT)
`serve.py acestep-v15-xl-sft` keeps the model loaded and works through `queue/acestep-v15-xl-sft/*.json` (a list of jobs each; the done ones
are renamed `.json.done` — those here are the prompts that made the game's tracks); `gen.py <list.json>` does one list without the server.
A job: `{"name", "caption", "lyrics": "[Instrumental]", "dur", "bpm", "key", "seeds": [...]}`, a variation of ours adds
`"x": {"task_type": "cover", "src_audio": ".../src/liked/<ours>.wav", "audio_cover_strength": 0.5}`. The other lists here (`battle*.json`,
`calm6.json`, `t1_tense.json`, `h*_choir.json`, `g1_grand.json`, `first.json`, `all6.json`) are the rounds as they were.
Before the user listens, the candidates are ranked: `clapscore.py` (CLAP) + `aes.py` (aesthetics) → `rank2.py` (fight) / `rank_calm.py`;
`intensity.py` (`tense.json`), `choir.py` (`grand.json`). The chosen: `tracks_rN.json` → `master.py tracks_rN.json` (levelled, mp3, straight
into `assets/audio`), `mktracks.py` → `assets/audio/tracks.js` (raise `audio_v.json` when a file changes under its name), then in the game's
checkout `node tools/pack_audio.js`, the cache-buster, `tests/music.spec.js`.

## The real voices of the chatter
`ia.sh` / `iaq.sh` / `iaget.sh` / `iameta.py` / `ianames.py` / `nasaq.py` find and fetch NASA's tapes; `seg.py` cuts them into bursts,
`asr.py` reads them (Whisper); `atc2.py` does the air traffic corpus (words found in the sound, names cut off or buried under interference);
`packs3.py` lays the phrases into packs (`out/packs/`), `voice_done.py` the old answers; `chk_voice.py` hears a cut again. Then `master.py`
(no arguments: the radio and the voice), `mktracks.py`, `pack_audio.js`.

## Our voices (`tts_cast/`, Ming-3.0-tts)
- **The cast**: `cast.json` and its `*.wav` (five calm, six for a fight), designed in `tmpv/ming_try*.py` (rounds 1–5; `ming_try2_harsh.py`
  is the fight voices' edge, used by `gen.py`).
- **The lines**: `lines.json` (`calm` / `fight`: runs of one or two phrases, two speakers; `voice`: the answers to the player by kind),
  `tags_new.json` (a run → what it is for: js/radio.js `NOTES`; `kind:sub`, `kind@cond`), `who.json` (a run's speakers fixed), `bad.json`
  (runs left out). Each round of lines is a script that appends to them: `event_lines.py`, `merge_lines.py`, `insp_lines.py`,
  `variety_lines.py`, `more_lines.py`, `stage28_lines.py` (each starts from its `lines_before_*.json`); `tags.py` tags the older runs by their words.
- **The steps**: `gen.py` (every phrase not yet in `items.json`: spoken by its speaker, heard again by Whisper, made again up to three times
  when the words do not match; → `out/`) → `air_all.py` (only phrases not aired yet: a real phrase's channel, crackle, fading, static… →
  `aired/`) → `pack.py` (the packs of ours and the event packs; a kind of one or two runs goes into all three event packs) → `master.py` →
  `mktracks.py` → `pack_audio.js`. `compare.py` holds ours against the real ones; `demo.py`, `demo/sampler28.py`, `cov_try/cov_try.py` make
  listening files.
- **Adding lines on another PC**: `items.json` says what was made, but the phrases themselves (`out/`, `aired/`, `out/packs/`) are not in the
  repository. Without them `gen.py` would make every phrase anew (other takes) and `pack.py` change every pack. So either copy those folders
  from the RTX 5080 PC, or make the new lines alone and add them to the game as packs of their own.
