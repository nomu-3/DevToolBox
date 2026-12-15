# DevToolBox

[日本語](../README.md) · [Download ZIP](https://github.com/nomu-3/DevToolBox/archive/refs/heads/main.zip) · [MIT License](../LICENSE)

Seven developer tools that run offline in your browser. Format JSON, convert text or check a file's SHA-256 digest without an account or a server.

![DevToolBox showing JSON input and formatted output in the Japanese interface](preview.png)

## Quick start

1. [Download the ZIP](https://github.com/nomu-3/DevToolBox/archive/refs/heads/main.zip) and extract the entire folder.
2. Open **`index.html`** in a browser. Keep the adjacent JS and CSS files in place.
3. Click **English** in the header. Pick a tool and paste a value. On small screens, the grid button opens the full list.
4. Use **Copy** or the download button to keep a result. The copy shortcut is **Ctrl + Enter** (**⌘ + Enter** on Mac).

Try switching between **Format** and **Minify** with this example. Both the large ID and the trailing zero in the price survive the round trip.

```json
{"id":9007199254740993,"price":19.90,"tags":["東京","開発"]}
```

## Tools

| Tool | Features |
| --- | --- |
| JSON formatter | Validate, format and minify while keeping key order, duplicate keys, number literals and string escapes |
| Base64 | Convert UTF-8 text to and from standard or URL-safe Base64 |
| URL codec | Encode or decode one query value or path component with `%20` or form-style `+` for spaces |
| UUID generator | Generate 1–100 random v4 UUIDs and switch letter case |
| SHA-256 | Compute a hexadecimal digest for text or a file up to 32 MiB |
| Unix time | Convert seconds, milliseconds and ISO 8601 timestamps with explicit offsets. View UTC and local time |
| Text statistics | Count graphemes, words, lines, UTF-8 bytes, Unicode code points and UTF-16 code units |

## Privacy and limits

- The app processes input locally without uploading text or files. Switching tools keeps input in page memory. Only language and theme preferences use local storage.
- Input is limited to 500,000 UTF-16 code units. JSON pretty-printing supports up to 128 nested levels and 2,000,000 output code units. Large results may omit highlighting or line numbers.
- Text fields normalize line endings to LF. Choose **File** in SHA-256 to hash the original bytes.
- Base64 decoding expects UTF-8 text. The URL codec treats the entire input as one component.
- Include a zone in dates, such as `2024-01-01T09:00:00+09:00` or `2024-01-01T00:00:00Z`. Fractional seconds support up to three digits.
- Word counts are estimates using Japanese segmentation. Text statistics require `Intl.Segmenter` and hashing requires Web Crypto. If the browser blocks clipboard access, manually copy the selected result.

## Development

No build step or runtime dependencies are needed. [core.js](../core.js) contains conversions, [app.js](../app.js) handles interactions, and [strings.js](../strings.js) stores both languages.

From the repository root, use Node.js 22 or later to run unit tests and optionally create a portable `DevToolBox.html` with styles, scripts and the MIT license embedded.

```sh
node --test
node scripts/bundle.js
```

With Playwright and Chromium available, run the optional offline browser checks against both versions. Set `CHROME_PATH` to an existing Chrome executable to use it instead of Playwright's Chromium.

```sh
node scripts/browser-check.js index.html DevToolBox.html
```

For [bug reports](https://github.com/nomu-3/DevToolBox/issues), include the browser, a fictional example and the expected result. For changes, check the related tests and both languages.

## License

[MIT License](../LICENSE) © 2026 Nomusan
