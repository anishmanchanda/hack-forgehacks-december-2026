"""Drive the real page in Chromium (Qt WebEngine): check each feature, then retake the screenshots in docs/.
Setup: .venv/bin/pip install PySide6-WebEngine
Run ./run.sh in another terminal, then: .venv/bin/python docs/tools/browser.py [http://localhost:8000] [--shots]
"""
import json, os, sys, tempfile
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
os.environ.setdefault("QTWEBENGINE_DISABLE_SANDBOX", "1")
os.environ.setdefault("QTWEBENGINE_CHROMIUM_FLAGS", "--single-process --in-process-gpu --disable-gpu --hide-scrollbars")
from PySide6.QtCore import QEventLoop, QTimer, QUrl
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineProfile
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWidgets import QApplication

base = next((a for a in sys.argv[1:] if a.startswith("http")), "http://localhost:8000")
shots, problems = "--shots" in sys.argv, []

class Page(QWebEnginePage):
    def javaScriptConsoleMessage(self, level, message, line, source):
        if level != QWebEnginePage.JavaScriptConsoleMessageLevel.InfoMessageLevel:
            problems.append(f"{message} ({source}:{line})")

app = QApplication(sys.argv[:1])
profile = QWebEngineProfile()  # off the record: nothing is kept
view = QWebEngineView()
page = Page(profile, view)
view.setPage(page)

def pause(ms):
    loop = QEventLoop()
    QTimer.singleShot(ms, loop.quit)
    loop.exec()

def js(code):
    loop, out = QEventLoop(), []
    page.runJavaScript(f"JSON.stringify((()=>{{{code}}})()??null)", 0, lambda v: (out.append(v), loop.quit()))
    QTimer.singleShot(20000, loop.quit)
    loop.exec()
    if not out or not out[0]:
        raise SystemExit("Script failed: " + code)
    return json.loads(out[0])

def until(condition, seconds=60):
    for _ in range(seconds * 10):
        if js("return !!(" + condition + ")"):
            return
        pause(100)
    raise SystemExit(f"Timed out: {condition}\n{problems}")

def check(name, ok):
    print("ok  " if ok else "FAIL", name)
    if not ok:
        problems.append(name)

def open_page(width, height):
    view.resize(width, height)
    view.show()
    view.load(QUrl(base + "/"))
    pause(500)
    until("document.readyState==='complete'&&document.querySelectorAll('#list button').length&&document.querySelector('#bars div')")

def shot(name, selector=None, height=None):
    if not shots:
        return
    if height:
        view.resize(view.width(), height)
    js(f"document.activeElement?.blur();{'document.querySelector(' + json.dumps(selector) + ').scrollIntoView()' if selector else 'scrollTo(0,0)'}")
    pause(700)
    view.grab().save(f"docs/{name}.jpg", "JPG", 88)

click = lambda text, root="document": js(f"const b=[...{root}.querySelectorAll('button')].find(b=>b.textContent.startsWith({json.dumps(text)}));b.click();return b.textContent")
text = lambda s: js(f"return document.querySelector({json.dumps(s)}).innerText")

open_page(1280, 900)
check("sample loads with 8 suggestions", js("return document.querySelectorAll('#list button').length") == 8)
check("each suggestion shows its strength", js("return [...document.querySelectorAll('#list em')].every(e=>/^(Strong|Medium|Weak) hint$/.test(e.textContent))"))
check("no sideways scrolling on desktop", js("return document.documentElement.scrollWidth<=innerWidth"))
print("     ", text("#hints"))
print("     ", text("#answer").replace("\n", " | "))
shot("top")
shot("pair", "#review", 860)
shot("tested", "#tested", 1500)
view.resize(1280, 900)

click("Hide 4 slips")
until("document.querySelector('#trial button')")
click("Reveal")
print("     ", text("#trialStatus"))
check("slips are revealed", "of 4 in the 8" in text("#trialStatus"))
shot("slips", "#practice")
click("Try 100 times")
until("document.querySelector('#trialStatus').textContent.startsWith('Average')")
print("     ", text("#trial").replace("\n", " | "))
click("Return to my marks")

before = text("#list")
click("Add meaning")
until("document.querySelector('#meaningStatus').textContent==='Using words and meaning.'&&!document.querySelector('#status').textContent", 90)
pause(500)
check("meaning loads and changes the list", text("#list") != before)
print("     ", text("#answer").replace("\n", " | "))
shot("meaning", "#review", 900)
click("Hide 4 slips")
until("document.querySelector('#trial button')")
click("Water drops")
until("document.querySelector('#list button')&&document.querySelector('[aria-pressed=true]').textContent==='Water drops'&&!/^(Loading|Reading)/.test(document.querySelector('#meaningStatus').textContent)")
check("a new set is read for meaning too", text("#meaningStatus") == "Using words and meaning.")
click("Back to words only")
pause(1500)
click("Max and the cat")
pause(1500)
check("back to words gives the first list again", text("#list") == before)

click("Use my own marks")
rows = "Answer,Points\n" + "\n".join(f"the water {'evaporated into the air' if i % 2 else 'froze hard'} {i},{i % 2}" for i in range(14))
js(f"const p=document.querySelector('#paste');p.value={json.dumps(rows)};p.dispatchEvent(new Event('input'))")
print("     ", text("#preview"))
check("a Points heading is skipped and named", text("#preview").startswith("Skipped the first row as headings: Answer, Points. 14 answers."))
click("Check my marks")
until("document.querySelector('#count').textContent==='14'&&document.querySelectorAll('#list button').length===3")
click("Change my mark")
click("Keep my mark")
click("Keep my mark")
check("review ends with a summary", "You kept 2 and changed 1" in text("#answer"))

open_page(390, 844)
check("no sideways scrolling on a phone", js("return document.documentElement.scrollWidth<=innerWidth"))
shot("mobile", None, 1500)
check("no console errors", not problems)
view.setPage(None)
if problems:
    print("\n".join(problems))
sys.stdout.flush()
os._exit(bool(problems))
