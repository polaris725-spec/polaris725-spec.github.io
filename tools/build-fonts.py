#!/usr/bin/env python3
"""사이트 글꼴 만들기.

하는 일
  1. 모든 HTML에서 화면에 나오는 글자를 모은다(주석, 태그 속성은 제외).
  2. EB Garamond가 담지 않는 글자(한글 등)만 골라 Google Fonts에 부분 글꼴을 요청한다.
     첫 페이지(index.html)의 글자는 nm-site-core, 다른 페이지에만 있는 글자는 nm-site-extra에 담는다.
  3. EB Garamond 라틴 글꼴 파일이 없으면 받는다.
  4. assets/fonts.css를 새로 쓴다.

쓰는 법 (사이트 폴더에서)
  python tools/build-fonts.py          글자가 바뀌었을 때만 다시 만든다
  python tools/build-fonts.py --force  무조건 다시 만든다

본문을 고친 뒤 올리기 전에 한 번 실행한다. 실행하지 않고 올려도 화면은 깨지지 않는다.
부분 글꼴에 없는 글자는 assets/site.js가 나중에 불러오는 Google의 나눔명조로 표시된다.
Python 표준 라이브러리만 쓴다.
"""
import html.parser
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "assets" / "fonts"
CSS_OUT = ROOT / "assets" / "fonts.css"
STATE = FONT_DIR / "nm-site.json"

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
API = "https://fonts.googleapis.com/css2"
EB_QUERY = "family=EB+Garamond:ital,wght@0,400;0,600;1,400&display=swap"
EB_SUBSETS = ("latin", "latin-ext")
KO_FAMILY = "Nanum+Myeongjo"
SITE_FAMILY = "NM Site"
CHUNK = 400          # 한 파일에 담는 글자 수. Google은 600자까지 한 번에 받는 것을 확인했다(2026-12).
LICENSES = {
    "OFL-EB-Garamond.txt": "https://raw.githubusercontent.com/google/fonts/main/ofl/ebgaramond/OFL.txt",
    "OFL-Nanum-Myeongjo.txt": "https://raw.githubusercontent.com/google/fonts/main/ofl/nanummyeongjo/OFL.txt",
}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read()


def parse_ranges(text):
    """'U+0000-00FF, U+0131' 꼴을 (시작, 끝) 목록으로 바꾼다."""
    out = []
    for part in text.split(","):
        part = part.strip().upper().replace("U+", "")
        if not part:
            continue
        a, _, b = part.partition("-")
        out.append((int(a, 16), int(b or a, 16)))
    return out


def to_ranges(chars):
    """글자 묶음을 unicode-range 문자열로 바꾼다. 이어진 코드는 한 구간으로 묶는다."""
    codes = sorted(ord(c) for c in chars)
    spans, start, prev = [], None, None
    for c in codes:
        if start is None:
            start = prev = c
        elif c == prev + 1:
            prev = c
        else:
            spans.append((start, prev))
            start = prev = c
    if start is not None:
        spans.append((start, prev))
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in spans)


class PageText(html.parser.HTMLParser):
    """화면에 나오는 글자와 연결된 스크립트 경로를 모은다."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth = 0
        self.chars = set()
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.depth += 1
            src = dict(attrs).get("src")
            if tag == "script" and src:
                self.scripts.append(src)

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.depth:
            self.depth -= 1

    def handle_data(self, data):
        if not self.depth:
            self.chars.update(data)


def script_chars(path):
    """스크립트가 화면에 쓸 수 있는 글자. 주석은 뺀다."""
    if not path.is_file():
        return set()
    text = path.read_text(encoding="utf-8")
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"(^|\s)//[^\n]*", r"\1", text)
    return set(text)


def page_chars(page):
    parser = PageText()
    parser.feed(page.read_text(encoding="utf-8"))
    chars = set(parser.chars)
    for src in parser.scripts:
        if re.match(r"^(https?:)?//", src):
            continue
        chars |= script_chars((page.parent / src).resolve())
    return chars


def chunks(chars):
    ordered = sorted(chars)
    return ["".join(ordered[i:i + CHUNK]) for i in range(0, len(ordered), CHUNK)]


def subset_font(text):
    """Google Fonts에서 주어진 글자만 담은 나눔명조 woff2를 받는다."""
    url = f"{API}?family={KO_FAMILY}&display=swap&text={urllib.parse.quote(text)}"
    css = fetch(url).decode("utf-8")
    if css.count("@font-face") != 1:
        raise SystemExit("Google이 부분 글꼴을 주지 않았다. CHUNK 값을 줄여 다시 실행한다.")
    return fetch(re.search(r"url\((https://[^)]+)\)", css).group(1))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    force = "--force" in sys.argv

    # EB Garamond가 맡는 글자 범위를 Google CSS에서 읽는다.
    eb_css = fetch(f"{API}?{EB_QUERY}").decode("utf-8")
    eb_blocks = []
    for name, body in re.findall(r"/\*\s*([\w-]+)\s*\*/\s*@font-face\s*\{(.*?)\}", eb_css, re.S):
        if name not in EB_SUBSETS:
            continue
        style = re.search(r"font-style:\s*([^;]+);", body).group(1).strip()
        weight = re.search(r"font-weight:\s*([^;]+);", body).group(1).strip()
        url = re.search(r"url\((https://[^)]+)\)", body).group(1)
        rng = re.search(r"unicode-range:\s*([^;]+);", body).group(1).strip()
        fname = f"eb-garamond-{name}{'-italic' if style == 'italic' else ''}.woff2"
        eb_blocks.append({"file": fname, "style": style, "weight": weight, "url": url, "range": rng})
    if not eb_blocks:
        raise SystemExit("EB Garamond 글꼴 목록을 읽지 못했다.")
    covered = [span for b in eb_blocks for span in parse_ranges(b["range"])]

    def needs_ko(ch):
        code = ord(ch)
        return code > 0x20 and not any(a <= code <= b for a, b in covered)

    # 페이지별 글자
    pages = sorted(p for p in ROOT.rglob("*.html")
                   if not any(part.startswith(".") or part == "tools" for part in p.relative_to(ROOT).parts))
    index = ROOT / "index.html"
    core = {c for c in page_chars(index) if needs_ko(c)}
    extra = set()
    for page in pages:
        if page != index:
            extra |= {c for c in page_chars(page) if needs_ko(c)}
    extra -= core

    plan = {}
    for i, text in enumerate(chunks(core)):
        plan["nm-site-core.woff2" if i == 0 else f"nm-site-core-{i + 1}.woff2"] = text
    for i, text in enumerate(chunks(extra)):
        plan[f"nm-site-extra-{i + 1}.woff2"] = text

    FONT_DIR.mkdir(parents=True, exist_ok=True)
    old = json.loads(STATE.read_text(encoding="utf-8")) if STATE.is_file() else {}
    files_ok = all((FONT_DIR / f).is_file() for f in list(plan) + [b["file"] for b in eb_blocks])
    if not force and old == plan and files_ok and CSS_OUT.is_file():
        print(f"변경 없음. 첫 페이지 {len(core)}자, 다른 페이지 {len(extra)}자.")
        return

    # 받기
    for b in eb_blocks:
        target = FONT_DIR / b["file"]
        if force or not target.is_file():
            target.write_bytes(fetch(b["url"]))
    for fname, url in LICENSES.items():
        target = FONT_DIR / fname
        if not target.is_file():
            target.write_bytes(fetch(url))
    for fname, text in plan.items():
        if force or old.get(fname) != text or not (FONT_DIR / fname).is_file():
            (FONT_DIR / fname).write_bytes(subset_font(text))
    for stale in FONT_DIR.glob("nm-site-*.woff2"):
        if stale.name not in plan:
            stale.unlink()

    # fonts.css
    lines = ["/* 이 파일은 tools/build-fonts.py가 만든다. 손으로 고치지 않는다. */", "",
             "/* EB Garamond: 라틴 글자 */"]
    seen = set()
    for b in eb_blocks:
        key = (b["file"], b["weight"])
        if key in seen:
            continue
        seen.add(key)
        lines.append(
            f'@font-face {{ font-family: "EB Garamond"; font-style: {b["style"]}; font-weight: {b["weight"]}; '
            f'font-display: swap; src: url(fonts/{b["file"]}) format("woff2"); unicode-range: {b["range"]}; }}')
    lines += ["", "/* 나눔명조: 사이트에 쓰인 글자만 담은 부분 글꼴 */"]
    for fname, text in plan.items():
        lines.append(
            f'@font-face {{ font-family: "{SITE_FAMILY}"; font-style: normal; font-weight: 400; '
            f'font-display: swap; src: url(fonts/{fname}) format("woff2"); unicode-range: {to_ranges(text)}; }}')
    CSS_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    STATE.write_text(json.dumps(plan, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")

    print(f"다시 만들었다. 첫 페이지 {len(core)}자, 다른 페이지 {len(extra)}자.")
    for f in sorted(FONT_DIR.glob("*.woff2")):
        print(f"  {f.stat().st_size / 1024:6.1f} KB  {f.name}")
    print(f"  {CSS_OUT.stat().st_size / 1024:6.1f} KB  fonts.css")


if __name__ == "__main__":
    main()
