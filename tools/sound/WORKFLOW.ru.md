# Как делать музыку для Earth Fleet Task Force

Инструкция для другой сессии Claude Code. Работа идёт на ПК с RTX 5080, всё лежит в `D:\ace_step`.
Репозиторий игры: `C:\Users\wladbelsky\Desktop\Earth-Fleet-Task-Force`, ветка `main` (CLAUDE.md, разделы «The page's own sound» и «Voices for what is new»).
Копия всех скриптов и этих заметок лежит в репозитории, в `tools/sound/` (с той же раскладкой папок); там же `README.md` — что ставить на новом ПК.
С пользователем говорим по-русски; код, комментарии и интерфейс на американском английском.

## Правила, которые нельзя нарушать

- **Ни один чужой трек, защищённый авторским правом, не подаётся в модель.** `cover` делаем только из наших собственных треков.
  Примеры, которые приводит пользователь, описываем словами в промпте. CLAP только **измеряет** треки (в том числе открытые), но ничего из них не порождает.
- Модели генерации — только с лицензией, разрешающей коммерческое использование результата: ACE-Step 1.5 (MIT). Не MusicGen и не YuE.
- `D:\ace_step\proxy.env` — учётные данные SOCKS5-прокси, нужны только для доступа к archive.org. Никогда их не печатать и не коммитить, файл держать вне репозитория.
- Коммит — только с разрешения пользователя, пуш — только по просьбе. Pushed-историю не переписывать.
- Вкусы пользователя:
  - **эмбиент** — медленный, тёмный, не весёлый (быстрые и бодрые отвергались);
  - **бой** — прог-метал или трейлерный оркестр, 156–165 bpm, с тяжёлой низкой медью (тромбоны, туба, кимбассо);
  - из открытых больше всего нравится Scott Buckley (Crusader, Goliath, Legionnaire, Vanguard).
- Пользователь сам слушает и выбирает номера («2, 5, 8 добавь»). В игру попадает только то, что он выбрал.

## Инструменты

- Python для всего: `D:\ace_step\app\python_embeded\python.exe` (torch 2.7.1+cu128, transformers 4.57.6).
  - Запускать с `PYTHONIOENCODING=utf-8`, иначе вывод в файл падает на cp1251.
  - В нём нет librosa: звук декодируем через ffmpeg.
  - Системный Python 3.13 и `pylib` к нему не подходят.
- ffmpeg: `D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe` (в PATH его нет).
- Node для упаковки и тестов (Docker не нужен):
  ```bash
  export PATH="/d/ace_step/node/node-v26.15.0-win-x64:$PATH" PLAYWRIGHT_BROWSERS_PATH='D:\ace_step\pwbrowsers'
  ```

## 1. Генерация: ACE-Step 1.5 XL-SFT

`serve.py` держит модель в памяти и выполняет очередь заданий.

```bash
cd /d/ace_step
rm -f queue/acestep-v15-xl-sft/stop          # иначе сервер сразу выйдет
PYTHONIOENCODING=utf-8 ./app/python_embeded/python.exe serve.py acestep-v15-xl-sft > gen/serve.out 2>&1   # в фоне
```

- Загрузка занимает около 11 минут: в `gen/serve.out` должна появиться строка `READY`. Модель XL выгружается частично на CPU.
- Очередь: каждый файл `queue/acestep-v15-xl-sft/<имя>.json` — это список заданий; берутся от старых к новым.
  Выполненный файл переименовывается в `.json.done`.
  - Результат каждого задания: `gen/<name>_<seed>.flac`.
  - Журнал: `gen/acestep-v15-xl-sft.log`, строки `OK|FAILED name seed секунды`, а в конце файла — `LIST <файл>`.
- Скорость: трек 240 с при 50 шагах генерируется примерно за 53 с.
- Остановить сервер: `touch queue/acestep-v15-xl-sft/stop` (лучше, чем убивать процесс). Если нужно убить — только тот процесс, который запустили сами.

### Формат задания

Новый трек:

```json
{"name": "c2_belt", "caption": "dark ambient space music, deep sub drone, glassy bell tones, ...", "lyrics": "[Instrumental]",
 "dur": 240, "bpm": 60, "key": "D major", "time": "4", "seeds": [401, 402, 403, 404]}
```

- `steps` по умолчанию 50, `shift` 3.0.
- В `x` можно передать любое поле `GenerationParams`.
- Вместо `[Instrumental]` в `lyrics` можно написать структуру разделами: для боевых это помогает драматургии.
  ```
  [Intro - low brass and percussion build tension]
  [Theme A - trombones and tuba carry the theme, full orchestra]
  [Development ...]
  [Breakdown - choir and low brass chorale]
  [Build ...]
  [Climax - everything at once, brass in octaves]
  [Finale]
  ```

Вариация нашего трека (`cover`):

```json
{"name": "c2c_belt", "caption": "...тот же или изменённый промпт...", "lyrics": "[Instrumental]", "dur": 240, "bpm": 60, "key": "D major",
 "seeds": [411, 412, 413],
 "x": {"task_type": "cover", "src_audio": "D:/ace_step/src/liked/q_belt_311.wav", "audio_cover_strength": 0.5}}
```

- Источник — wav **нашего** понравившегося трека, его кладём в `src/liked/` (его flac из `gen/` → wav через ffmpeg).
- `audio_cover_strength` 0.5–0.6: меньше — свободнее, больше — ближе к оригиналу.
- Хорошо работает смесь: на каждый промпт по 3–4 сида с нуля плюс по 3 сида `cover` от каждого понравившегося трека.

### Что пишем в промпт

**Эмбиент**, 240 с, 60 bpm:
- slow evolving pads, deep drone, beatless, wide reverb, weightless, vast;
- тёмные краски: dark ambient, sub drone, glassy bells, solo cello, distant horn;
- ничего бодрого: без арпеджио в темпе и без «hopeful/uplifting» в главной роли.

**Бой**, 150–165 с, 156–165 bpm, минор:
- «Cinematic progressive metal with symphony orchestra, the low brass section dominates the mix: four trombones, two bass trombones,
  tuba and cimbasso play the main theme loud in unison… polyrhythmic drums, racing strings, choir, dark space opera, intense from the first second»;
- или трейлерный оркестр без гитар.

Модель сама не зацикливает трек. Это и не нужно: игра играет треки подряд, перемешанными.

## 2. Отбор кандидатов перед прослушиванием

Генерируем много (30–50 вариантов), а пользователю отправляем 8 лучших. Ранжируем двумя моделями.

**CLAP** (`clapscore.py`):
- Модель: `hf/clap_fixed`. Модель с Hub `laion/larger_clap_music` **не годится**: она нетренированная, все bias нулевые. Правильную собрал `clapconv.py` из оригинального LAION-чекпойнта (`hf/laion_orig/music.pt`).
- Запуск: `clapscore.py "<glob>" ...` → `clap.json` (оценки по парам промптов `brass`, `brass_g`, `epic`, `orch`, `guitar`) и `clap_emb.npz` (эмбеддинги).
  - Скрипт режет трек на 10-секундные окна каждые 20 с и нормирует RMS.
- **CLAP очень чувствителен к mp3 с низким битрейтом.** Тот же трек в LAME q6 похож на свой flac лишь на 68 %.
  Поэтому кандидатов перед сравнением с треками игры кодируем так же, как в игре: calm — `-q:a 6`, fight — `-q:a 5`.
  Ключ в оценках — имя файла.

**Aesthetics** (`aes.py <glob>`):
- Модель Meta audiobox-aesthetics (`hf/aes`, библиотека в `pylib_aes`) → `aes.json` (PQ, CE, PC, плюс onsets в секунду, quiet).
- Итоговая оценка — PQ + CE + 0.5·PC.

**Ранжирование:**
- `rank2.py [N]` — боевые. Складываются z-оценки:
  - сходство с центром понравившихся (`LIKED`);
  - сходство с открытыми Бакли (`OPEN`);
  - `epic`, `orch`, `brass_g`;
  - aesthetics.
  Фильтр по префиксу имени (`k.startswith('z2')`) правим под новую партию.
- `rank_calm.py` — эмбиент: сходство с нашими calm (`OURS`) и со всеми calm игры, «спокойствие» (−epic) и aesthetics.
  Фильтр — `c2…` и `.mp3`, правим под партию.
- В списки `LIKED` / `OURS` добавляем то, что пользователь уже выбрал.

**Прослушивание:**
- Отправляем 8 лучших файлом через SendUserFile в `out/<буква>/` с именами вида `a1_new_belt.mp3`, `c2_var_of_broadside.mp3`. По имени видно, новый это трек или вариация чего.
- Держим соответствие «номер → flac» (например, a2 = `gen/c2_belt_403.flac`), чтобы потом поставить выбранные.

## 3. Как выбранное попадает в игру

1. Записываем список выбранных: `tracks_rN.json`, например
   ```json
   [["gen/c2_belt_403.flac","calm_dark_belt","calm"], ...]
   ```
   Имя: `calm_<english_words>` или `fight_<english_words>`. Заголовок трека — из имени.
   Дописываем туда же `tracks_ours.json` (там все наши треки).
2. `master.py tracks_rN.json` выравнивает громкость (calm −21 LUFS, fight −17), обрезает тишину по краям и пишет mp3 прямо в `assets/audio/` репозитория.
   Битрейт: calm VBR q6, fight q5.
   - Без аргументов (или с `radio`) скрипт пересобирает радиопаки и голос из `out/packs/*.wav`.
3. Открытые треки (не наши) — автора и лицензию вписать в словарь `T` в `mktracks.py`.
   **Указать их в разделе Licence файла `README.md`** в таком же виде, как Kevin MacLeod / OpenGameArt / Scott Buckley.
4. `mktracks.py` генерирует `assets/audio/tracks.js` (`AUDIO_FILES`: calm, fight, radioCalm, radioFight, voice).
   - Если файл поменялся **под тем же именем**, поднять `D:\ace_step\audio_v.json` на единицу (это `AUDIO_V`) и запустить `mktracks.py` ещё раз.
5. В репозитории `node tools/pack_audio.js` упаковывает каждый mp3 в `<name>.mp3.js` (`AUDIODATA(...)`): так звук грузится и из `file://`.
6. В `index.html`, `showroom.html` и CLAUDE.md поднять кеш-бастер `v=N` на всех тегах (`sed -i 's/v=141/v=142/g'`).
   В CLAUDE.md обновить список треков и счёт («In all: calm 14 (85 min), fight 20 (58 min)»).
7. Проверки:
   ```bash
   npx prettier --check assets/audio/tracks.js
   npx playwright test tests/music.spec.js tests/repo.spec.js tests/app.spec.js
   ```
   Тест «with the sound off in the settings not a file is asked for» иногда случайно падает при параллельном прогоне. Перезапустить его отдельно.
8. Коммит и пуш — только когда пользователь разрешил.

## Голос и радио (то же устройство)

Настоящие голоса (болтовня на фоне, вперемешку с нашими):
- записи NASA с archive.org (общественное достояние) — через прокси;
- корпус UWB-ATCC (CC BY-NC-SA 4.0).

Ответы на действия игрока и реплики на события — только наши синтетические голоса (раздел ниже).

Расшифровки лежат в `seg/*.json` (`[a, b, lev, snr, conf, text]`) и `atc_all.json`, сам звук — в соседних `.npz`.
- `packs3.py` собирает радиопаки.
- `voice_done.py list | make <ключи>` делает фразы на завершение миссии: ключ вида `sts134-launch_M@5383.92` → `out/packs/voice_done_N.wav`, плюс `voice.json`.
- Каждую нарезку перепроверяем Whisper'ом (`chk_voice.py`, путь к файлам поправить): лишний хвост или обрезанное слово — выбрасываем.
- Фразы с именами людей и кораблей не берём.
- Дальше — пункты 2, 4, 5 раздела 3: `master.py` без аргументов, `mktracks.py`, `pack_audio.js`.

## Синтетические голоса для радио: Ming-3.0-tts (с 2026-12-15, в игре)

Сначала были пробы; с 2026-12-15 наши голоса в игре: ответы игроку, реплики на события, часть болтовни.

- **Модель:** `inclusionAI/Ming-3.0-tts-0.5B`, лицензия MIT.
  - Веса: `hf/ming-3.0-tts-0.5b` (2,8 ГБ). Скачаны curl'ом с `--limit-rate 6M` — пользователь просит ограничивать скорость загрузки 6 МБ/с.
  - Код: `ming/` (клон github.com/inclusionAI/Ming-3.0-tts).
- **Зависимости:** модель работает **только на transformers 4.46.3**. На 4.57 у ACE-Step выдаёт бессмыслицу по кругу («I'm sorry…»). Её версии лежат в `pylib_ming_tf`: transformers 4.46.3, tokenizers 0.20.3, accelerate 1.3.0, diffusers 0.33.0. Скрипт ставит эту папку в начало `sys.path`. Недостающие пакеты (x_transformers, onnxruntime, inflect) лежат в `pylib_ming` и добавляются в конец пути. Torch берётся из embedded-Python. ACE-Step это не затрагивает.
- **Скорость:** 3 ГБ видеопамяти, около 10 с на 4 с речи.
- **Однообразие:** по умолчанию `temperature=0`, и это главная причина монотонности. Ставить 0.8.
- **Сбой:** изредка модель не останавливается после фразы. Обрезать, если выход длиннее 1.2 + 0.09·len(text) секунд. Один голос, gunner, сломался так целиком.
- **Голос плывёт:** без образца голос меняется от фразы к фразе. Порядок такой:
  1. сделать одну фразу по описанию голоса (`VOICE_DESIGN`, `controls={"style": ...}`) или по свободной инструкции (`FREEFORM`);
  2. дальше клонировать **эту же фразу модели** (`task="TTS"`, `prompt_wav_path`, `prompt_text`, `use_spk_emb=True`).

  Клонируются только голоса, сгенерированные моделью, никогда не голоса настоящих людей.
- **Отобранный состав:** `tts_cast/cast.json` и образцы `tts_cast/*.wav`.
  - Спокойные: ctrl_03 (лучший), ctrl_04 (замедлить, atempo 0.88), ctrl_free_06, calm_03, c_comms.
  - Боевые: pilot_07, xo, tactical (ускорить, atempo 1.1, плюс шипение, треск и провалы), f_cic, f_lead, f_gunnery.
  - Боевые идут через фильтр игры (`packs3.voice(..., F=True)`) и сверху через `tmpv/ming_try2_harsh.py`.
- **Что пользователь отвергал:**
  - готовые голоса UK_George и US_Emma — монотонно и искусственно;
  - шёпот с придыханием («почти эротический») — совсем плохо;
  - паника и крик;
  - слишком быстрая речь, которую замедление не спасает.

  Присылать только версии через радиофильтр, а фразы в файле отделять писком, чтобы можно было назвать номер.
- **Скрипты:** `tmpv/ming_try*.py` (раунды 1–5), `tmpv/wh.py` (проверка распознаванием).

### Помехи на наших голосах (после gen.py)
- `tts_cast/air_all.py [--check]` — каждая фраза из `out/` получает «канал» настоящей фразы (полоса и шум её пауз), треск, замирания, статику, свист, далёкий голос → `aired/`. `--check` сравнивает распознавание Whisper до и после. Настройки — `KIND` в `air.py`.
- `tts_cast/compare.py` — наши пакеты против настоящих: шум в паузах, полоса. Цель: p95−p10 чуть ниже настоящих (спокойные 27 дБ, бой 23).
- Порядок: `gen.py` → `air_all.py` → `pack.py` → `master.py` → `mktracks.py` (поднять `audio_v.json`) → `node tools/pack_audio.js`. Диалоги с неверно сказанными словами — в `bad.json`.

### Как дописать реплики (этап 28, 2026-12-18)
1. Скрипт раунда в `tts_cast/` по образцу `stage28_lines.py`: берёт `lines_before_<раунд>.json` и `tags_before_<раунд>.json` (сохраняет их при
   первом запуске), дописывает прогоны в `lines.json`, теги в `tags_new.json` (`kind`, `kind:sub`, `kind@cond`), фиксированных говорящих в
   `who.json` (например, диспетчер Covenant — всегда `ctrl_04`), ответы игроку в `L["voice"][kind]`. Испорченные — в `bad.json`.
2. `gen.py` — делает только то, чего нет в `items.json`. Фразы с ошибкой Whisper > 0.2 посмотреть: созвучия (berth / birth) — норма,
   неверное слово — переписать текст, удалить id из `items.json`, `gen.py <id>` ещё раз.
3. `air_all.py` — помехи только на новые фразы (`--all` — на все заново: тогда поменяются все пакеты).
4. `pack.py` — новые виды перемешиваются своим генератором (`R2`), а старый `R` прокручивается как раньше: пакеты «наших» остаются байт в байт
   прежними, меняются только три пакета событий на настроение. Вид с одним-двумя прогонами кладётся во все три пакета.
5. `master.py` (без аргументов), поднять `audio_v.json`, `mktracks.py`, в репозитории `node tools/pack_audio.js`, кеш-бастер, тесты.
6. В игре: вид в `RADIO.NOTES` (js/radio.js), `note` там, где событие видно (`BATTLE.note`), а события самой игры — `SIM.ev(kind, sub)`
   (звучат только вживую, не из времени отсутствия). Перед генерацией черновики читаем с пользователем, образцы — через радиофильтр.
