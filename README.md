# quran-tasmee

A Web Component for memorization checks (tasmee'): the reader recites a range of ayat, speech recognition runs on the device, and each word is coloured as correct, wrong, missing, or unsure. There is no server and no recording is sent anywhere.

- Speech recognition: Transformers.js in a Web Worker, WebAssembly backend.
- Model: `Rayen0/whisper-base-ar-quran-onnx` at a pinned commit, quantized (q8), about 80 MB on first use, then cached by the browser.
- Quran text: Tanzil Uthmani text, unchanged (CC BY 3.0, see NOTICE.md).
- Licence of this code: MIT.

## Important: where the model comes from

The official `tarteel-ai/whisper-base-ar-quran` repository has **no ONNX files**. This library uses the ONNX conversion `Rayen0/whisper-base-ar-quran-onnx` (Apache-2.0), pinned to commit `5bd7cf8f87512f0f951b0a03b485ff1bb895cc23`. The conversion is a third-party project; its accuracy claims were not verified by this project beyond the tests listed below.

## Install

This library is **not published to npm yet**. To use it, clone this repository and run:

```sh
npm ci && npm run build
```

Serve the `ort/` folder next to your page. The build copies it to `dist/ort/` (library) and `dist-demo/ort/` (demo). The onnxruntime WebAssembly files are required. The element loads them from `asset-base`, which defaults to `./ort/` relative to the library file.

```html
<script type="module" src="/quran-tasmee/quran-tasmee.js"></script>

<quran-tasmee surah="1" from-ayah="1" to-ayah="7" mode="hide"
              asset-base="/quran-tasmee/ort/"></quran-tasmee>

<script type="module">
  const el = document.querySelector('quran-tasmee');
  el.addEventListener('tasmee-result', (e) => console.log(e.detail.percent));
</script>
```

The microphone needs a secure page (HTTPS, or `localhost` while testing).

## Attributes

| Attribute | Values | Default | Meaning |
|---|---|---|---|
| `surah` | 1 to 114 | `1` | Surah number. |
| `from-ayah` | 1 to the last ayah of the surah | `1` | First ayah in the range. |
| `to-ayah` | from-ayah to the last ayah | last ayah | Last ayah in the range. |
| `mode` | `hide` or `show` | `hide` | `hide`: words stay hidden until recited correctly; wrong and missing words show their text only when the session ends. `show`: all text is visible with colours. |
| `asset-base` | URL | `./ort/` | Where the onnxruntime WebAssembly files are served from. |

The element has a start/stop button, a reset button, a status line and a score. Public methods: `start()`, `stop()`, `reset()`.

## Word colours

- Correct: green.
- Wrong: red, wavy underline.
- Missing: grey, dashed underline.
- Unsure: amber, with the prompt **"أعد القراءة"** (read it again). An unsure word is **not** judged wrong.
- Hidden (hide mode, not yet recited): grey placeholder.

## Events

All events are `CustomEvent`s that bubble and cross the shadow boundary. They are dispatched on the `<quran-tasmee>` element.

| Event | `detail` | When |
|---|---|---|
| `tasmee-progress` | `{ status, file?, percent? }` | Model download and load progress. `percent` is 0 to 100 when known. |
| `tasmee-status` | `{ state }` where state is `idle`, `loading`, `listening`, `stopping` or `stopped` | Session state changes. |
| `tasmee-word` | `{ surah, ayah, wordIndex, position, word, status, heard?, similarity? }` | A word became `correct`, `wrong` or `missing`. `wordIndex` is the position in the ayah (from 0); `position` is the position in the range (from 0). `heard` is what the recogniser heard instead, when it heard something. `similarity` is 0 to 1. |
| `tasmee-unsure` | `{ surah, ayah, wordIndex, position, word, status: 'unsure', message: 'أعد القراءة', heard?, similarity? }` | A word could not be judged reliably. |
| `tasmee-result` | `{ surah, fromAyah, toAyah, final, percent, counts, errors, unsure, extra, words }` | After each update while listening (`final: false`) and once more when the reader stops (`final: true`). `counts` is `{ total, correct, unsure, wrong, missing, pending }`. `errors` is wrong plus missing. `unsure` is the number of unsure words. `extra` is the number of heard words that matched nothing in the range. `words` is the list of `{ surah, ayah, wordIndex, status }`. |
| `tasmee-error` | `{ code, message }` | `code` is `model-load-failed`, `mic-denied`, `mic-unavailable`, `unsupported`, `recognition-failed` or `invalid-range` (surah or ayah numbers are outside the Quran). The message is a short Arabic text; raw browser error text is never passed on. |

### Percentage formula

```
percent = round( 100 × correct / total )
```

`total` is the number of words in the selected range (all ayat from `from-ayah` to `to-ayah`). `correct` is the number of words whose status is `correct`. Unsure, wrong, missing and pending words earn no credit. Unsure words are never counted as wrong. Extra heard words are not in `total` and do not change the score.

## How a word is judged

Text is compared after normalization. Normalization only removes marks and tatweel, unifies common letter forms (for example alef forms, ya and alef maqsura, ta marbuta), and removes punctuation. The stored Quran text is never changed.

- An exact match is **correct**.
- A close match (similarity 0.6 or more), or a match that only differs in alef, is **unsure**.
- Otherwise a heard word that does not match is **wrong**. A reference word that was not heard is **missing**. A reference word at the end of the range that has not been heard yet stays **pending** until the reader stops.

## Limits

- No tajweed or tashkeel judgement. Only word identity is checked; vowels, madd and pronunciation are not graded.
- Accuracy is not guaranteed. Results are advisory and should not be used as a formal assessment.
- Unsure flags are a sign to recite again, not a verdict.
- The recogniser has no per-word confidence. Only the similarity between the heard and expected word is available.
- Speech is processed in segments of up to 10 seconds. The model reads a fixed 30-second window, so the cost per segment is roughly constant.
- On GitHub Pages the page cannot set the cross-origin isolation headers, so the WebAssembly backend runs single-threaded. This is slower.
- Recognition speed on phones and tablets has **not** been measured (see Verification below).
- Hard-to-hear recitation, background noise, and non-standard recitation styles lower accuracy.

## Offline use

The first run downloads the model (about 80 MB) and the WebAssembly files. The browser stores the model in its Cache Storage (`transformers-cache`), so later runs read it from the device. After one successful load, the page works without a network connection, as long as the page itself, the `ort/` files and the cache are available. Clearing site data removes the cache and the next run downloads the model again.

## Flutter (WebView) embedding

Host the built demo or your own page over HTTPS, then load it in `webview_flutter`. Results can be passed to Flutter through a JavaScript channel.

```dart
final controller = WebViewController()
  ..setJavaScriptMode(JavaScriptMode.unrestricted)
  ..addJavaScriptChannel('TasmeeChannel',
      onMessageReceived: (msg) => debugPrint(msg.message))
  ..loadRequest(Uri.parse('https://example.com/tasmee/'));
```

Inside the page, forward the events you need:

```js
document.querySelector('quran-tasmee').addEventListener('tasmee-result', (e) => {
  TasmeeChannel.postMessage(JSON.stringify(e.detail));
});
```

Microphone permission:

- Android: add `<uses-permission android:name="android.permission.RECORD_AUDIO" />` and `<uses-permission android:name="android.permission.INTERNET" />` to `android/app/src/main/AndroidManifest.xml`. Ask for the runtime microphone permission before starting. Check that the WebView grants the page's microphone request (the `webview_flutter` Android platform handles web permission requests; this was not tested here).
- iOS: add `NSMicrophoneUsageDescription` with a short explanation to `ios/Runner/Info.plist`. WKWebView asks the user the first time the page uses the microphone (iOS 14.3 or later).

First-run note for the app: the model is about 80 MB and is downloaded the first time. Show a progress message (from `tasmee-progress`) and warn users on mobile data.

## Model and licence notes

- Code: MIT (LICENSE).
- Quran text: Tanzil Uthmani text, CC BY 3.0. The text must not be changed, and copies must keep the copyright block and name Tanzil with a link (NOTICE.md, THIRD_PARTY_LICENSES.md).
- Model: Apache-2.0 (ONNX conversion by Rayen0, based on tarteel-ai/whisper-base-ar-quran, which is Apache-2.0). Whisper is by OpenAI (MIT).
- Transformers.js: Apache-2.0. onnxruntime-web: MIT.
- Recitation audio is **not** included. Third-party recitation sites (for example everyayah.com) do not state a licence for their audio. Do not add such audio to this repository or to a published copy.

## Development

```sh
npm ci
npm run typecheck   # TypeScript, strict
npm test            # unit tests (Vitest)
npm run build       # library in dist/, demo in dist-demo/
npm run dev         # demo dev server
BASE_PATH=/quran-tasmee/ npm run build:demo   # demo for a project site
```

GitHub Actions: `.github/workflows/ci.yml` runs typecheck, tests and the build. `.github/workflows/pages.yml` deploys the demo to GitHub Pages when started by hand; set the repository variable `PAGES_BASE_PATH` (for example `/quran-tasmee/`) for a project site.

### Verification done for this release

- Typecheck: passes.
- Unit tests: 35 tests in 5 files pass. They cover normalization, alignment and scoring, the Recitation session, the Tanzil file (checksum and copyright block), and resampling and speech segmentation.
- Production build: library and demo both build. The library's main file is about 1.4 MB (about 290 kB gzipped), most of it the Quran text. The model is not in the bundle.
- Headless browser run (Chromium on a Linux VM, not a phone): the demo page loads, the `<quran-tasmee>` element renders right to left with 29 word placeholders for Al-Fatiha, no horizontal overflow at a 390 x 844 phone-portrait size, and the worker loads the model in the browser (progress reached "ready"). The model load time was not recorded in this run.
- Layout checks at 768 x 1024 (tablet portrait) also show no horizontal overflow. Landscape and real devices were not checked.
- Not run in the browser: live transcription. The headless browser had no microphone, so the session stopped with `mic-unavailable`. In-browser per-ayah timing is therefore **not** measured.
- Pilot numbers (Node.js on a cloud VM, not a browser or a tablet): about 2.1 to 2.5 s per ayah on CPU, accuracy on professional-reciter audio for Al-Fatiha (strict 93% clean, 86 to 90% with 10 dB noise). These are the pilot's numbers and are not a measurement of this library in a browser.

### Not verified

- Speed on a phone or tablet. This has not been measured.
- Accuracy on real student recitations. The only test audio was professional-reciter Al-Fatiha.
- The Flutter app itself. The snippets above were not run in a Flutter project.

## العربية

**تسميع القرآن** مكتبة Web Component تقرأ الآيات من الميكروفون وتلوّن كل كلمة: صحيحة، أو خاطئة، أو ناقصة، أو "أعد القراءة" عندما لا يكون التعرف واضحاً. التعرف على الكلام يتم على جهازك، ولا يتم إرسال أي تسجيل لأي خادم.

**التثبيت:** المكتبة غير منشورة على npm بعد. انسخ المستودع وشغّل `npm ci && npm run build`، واعرض مجلد `ort/` مع الصفحة.

**الخصائص:** `surah` رقم السورة، و`from-ayah` و`to-ayah` أول وآخر آية، و`mode` بقيمة `hide` (إخفاء) أو `show` (إظهار).

**الأحداث:** `tasmee-word` للكلمة، و`tasmee-unsure` لـ "أعد القراءة"، و`tasmee-result` للنتيجة، و`tasmee-error` للأخطاء، و`tasmee-progress` و`tasmee-status` للتحميل والحالة.

**النسبة:** عدد الكلمات الصحيحة ÷ عدد كلمات المدى × 100، مع التقريب لأقرب رقم صحيح. الكلمات "أعد القراءة" لا تُحسب خاطئة.

**الحدود:** لا يوجد حكم على التجويد أو التشكيل، والدقة غير مضمونة، والنتائج استرشادية.

**النموذج:** المستودع الرسمي `tarteel-ai/whisper-base-ar-quran` لا يحتوي على ملفات ONNX، لذلك نستخدم نسخة `Rayen0/whisper-base-ar-quran-onnx` بنفس رقم الإصدار المثبت، بحجم حوالي 80 ميجابايت عند أول تشغيل ثم يُحفظ في المتصفح.

**الرخص:** الكود MIT. نص القرآن من تنزيل بترخيص CC BY 3.0 دون تعديل، ويجب ذكر المصدر. التفاصيل في ملفات NOTICE.md وTHIRD_PARTY_LICENSES.md.

**الاستخدام داخل تطبيق Flutter:** عبر `webview_flutter` مع قناة JavaScript، وتحتاج صلاحية الميكروفون على أندرويد وiOS. أول تشغيل يحمّل حوالي 80 ميجابايت.

**ما لم يُختبر:** السرعة على الهاتف أو اللوح لم تُقس، والدقة اختُبرت على تسجيلات قارئ محترف لسورة الفاتحة فقط.
