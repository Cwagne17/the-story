#!/usr/bin/env python3
"""Convert pinned USX and USFX distributions into chapter files."""
import argparse
import hashlib
import json
import re
import urllib.request
from io import BytesIO
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
BOOKS = json.loads((ROOT / "app/lib/scripture/books.json").read_text())
OUTPUT = ROOT / "public/scripture"
SOURCES = {
    "bsb": {
        "name": "Berean Standard Bible",
        "edition": "Third printing, publisher USX archive dated 2026-03-08",
        "source": "https://bereanbible.com/bsb_usx.zip",
        "license": "https://berean.bible/terms.htm",
        "sha256": "f5d9424c5e3c97db2497219343748d9d27f8c5b72ceb5017b2a0fbbb6bd6ace1",
        "attribution": "The Berean Standard Bible is produced in cooperation with Bible Hub, Discovery Bible, OpenBible.com, and the Berean Bible Translation Committee. Public domain (CC0).",
    },
    "web": {
        "name": "World English Bible",
        "edition": "American Protestant edition (WEBP / engwebp), 2020 stable text, USFX archive built 2026-11-24",
        "source": "https://ebible.org/Scriptures/engwebp_usfx.zip",
        "license": "https://ebible.org/find/details.php?id=engwebp",
        "sha256": "21e3b4fb18cc6627e8f9251ee4273f1182e3540bc5cf78c84ac74eddeb5a72d2",
        "attribution": "World English Bible, American Protestant edition. Public domain. World English Bible is a trademark of eBible.org.",
    },
}
CANON = {book["id"].upper() for book in BOOKS}
BLOCKS = re.compile(r"^(p|pmo|pc|pi1|m|mi|nb|q[1-3]|qr|li[12])$")
HEADINGS = re.compile(r"^(s[12]?|d|qa|r|ms[1-3]?|mr|sp|cl|cp)$")
CHAPTER = re.compile(r"^[1-9][0-9]*$")
VERSE = re.compile(r"^[1-9][0-9]*(?:-[1-9][0-9]*)?$")
INLINE = {"wj", "qs", "k", "bk", "wh", "ref", "fr", "ft", "fqa", "fv", "fq", "fl", "xo", "xt"}


def style(node):
    return node.get("style") or node.get("sfm") or node.tag


def put(parts, part):
    if not part:
        return
    if isinstance(part, str) and parts and isinstance(parts[-1], str):
        parts[-1] += part
    else:
        parts.append(part)


def inline(node):
    marker = style(node)
    parts = []
    put(parts, node.text)
    for child in node:
        for item in inline(child):
            put(parts, item)
        put(parts, child.tail)
    if marker == "w":
        # Strong's word-number links are presentation metadata, not Scripture text.
        return parts
    if marker in {"f", "x"}:
        return [{"kind": "note", "style": marker, "caller": node.get("caller", "+"), "parts": parts}]
    if marker not in INLINE:
        raise ValueError(f"Unsupported inline marker {marker}")
    target = node.get("loc") or node.get("tgt")
    return [{"kind": "span", "style": marker, "parts": parts, **({"target": target} if target else {})}]


def is_content(parts):
    return any(not isinstance(p, str) or p.strip() for p in parts)


MILESTONES = {"verse", "v", "ve"}


def flow(container):
    """Yield inline parts and verse milestones, even inside a styled quotation."""
    if container.text:
        yield container.text
    for child in container:
        if child.tag in MILESTONES:
            yield child
        elif any(item.tag in MILESTONES for item in child.iter()):
            marker = style(child)
            if marker not in INLINE:
                raise ValueError(f"Unexpected milestones inside {marker}")
            for item in flow(child):
                if isinstance(item, ET.Element):
                    yield item
                else:
                    yield {"kind": "span", "style": marker, "parts": [item]}
        else:
            yield from inline(child)
        if child.tail:
            yield child.tail


def chapter_blocks(book_id, lines, number):
    blocks = []
    previous_verse = 0
    active = None
    marker_count = 0
    for line in lines:
        marker = style(line)
        if re.fullmatch(r"mt[1-3]?", marker):
            continue
        if marker == "b":
            blocks.append({"style": marker, "segments": []})
            continue
        is_heading = bool(HEADINGS.fullmatch(marker))
        if is_heading and not any(child.tag in MILESTONES for child in line.iter()):
            parts = []
            put(parts, line.text)
            for child in line:
                for part in inline(child):
                    put(parts, part)
                put(parts, child.tail)
            if is_content(parts):
                blocks.append({"style": marker, "heading": parts, "segments": []})
            continue
        if not is_heading and not BLOCKS.fullmatch(marker):
            raise ValueError(f"Unsupported paragraph marker {marker}")
        segments = []
        segment = {"verse": active, "parts": []}
        for node in flow(line):
            if isinstance(node, ET.Element):
                if is_content(segment["parts"]) or segment.get("start"):
                    segments.append(segment)
                active = None
                if node.tag != "ve":
                    active = node.get("number") or node.get("id")
                    if not active or not VERSE.fullmatch(active):
                        raise ValueError(f"Invalid verse {active} in {book_id} {number}")
                    first, last = (int(v) for v in (active.split("-") if "-" in active else [active, active]))
                    if first <= previous_verse or last < first:
                        raise ValueError(f"Duplicate or out-of-order verse {active} in {book_id} {number}")
                    previous_verse = last
                    marker_count += 1
                segment = {"verse": active, "parts": [], **({"start": True} if active else {})}
            else:
                put(segment["parts"], node)
        if is_content(segment["parts"]) or segment.get("start"):
            segments.append(segment)
        if segments:
            blocks.append({"style": marker, "segments": segments})
    detected = sum(node.tag in {"verse", "v"} for line in lines for node in line.iter())
    if not marker_count or detected != marker_count:
        raise ValueError(f"Invalid verse structure in {book_id} {number}: {marker_count}/{detected}")
    return {"book": book_id, "number": number, "blocks": blocks}


def convert_book(identifier, book):
    chapters = []
    lines = []
    number = 0
    for element in book:
        if element.tag in {"c", "chapter"}:
            if number:
                chapters.append(chapter_blocks(identifier, lines, number))
            label = element.get("number") or element.get("id")
            if not label or not CHAPTER.fullmatch(label) or int(label) != number + 1:
                raise ValueError(f"Invalid chapter {identifier} {label}")
            number = int(label)
            lines = []
        elif number:
            lines.append(element)
    if number:
        chapters.append(chapter_blocks(identifier, lines, number))
    if not chapters:
        raise ValueError(f"No chapters in {identifier}")
    return chapters


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def read_archive(edition, filename):
    source = SOURCES[edition]
    payload = filename.read_bytes() if filename else urllib.request.urlopen(source["source"], timeout=45).read()
    checksum = hashlib.sha256(payload).hexdigest()
    if checksum != source["sha256"]:
        raise ValueError(f"{edition.upper()} checksum {checksum} differs from the pinned edition")
    with ZipFile(BytesIO(payload)) as archive:
        if edition == "bsb":
            roots = [ET.fromstring(archive.read(name)) for name in archive.namelist() if name.endswith(".usx")]
            pairs = [(root.find("book").get("code"), root) for root in roots]
        else:
            root = ET.fromstring(archive.read("engwebp_usfx.xml"))
            pairs = [(book.get("id"), book) for book in root.findall("book") if book.get("id") in CANON]
    books = dict(pairs)
    if len(pairs) != len(books) or set(books) != CANON:
        raise ValueError(f"{edition.upper()} does not contain the expected 66 unique books")
    return books


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for edition in SOURCES:
        parser.add_argument(f"--{edition}-zip", type=Path, help="Use a local copy of the pinned upstream archive")
    args = parser.parse_args()
    converted = {}
    for edition in SOURCES:
        books = read_archive(edition, getattr(args, f"{edition}_zip"))
        converted[edition] = {book["id"]: convert_book(book["id"], books[book["id"].upper()]) for book in BOOKS}
        count = sum(map(len, converted[edition].values()))
        if count != 1189:
            raise ValueError(f"{edition.upper()} has {count} chapters instead of 1189")
    metadata = []
    for edition, books in converted.items():
        metadata.append({"id": edition, **SOURCES[edition], "chapters": {book: len(chapters) for book, chapters in books.items()}})
        for book, chapters in books.items():
            for chapter in chapters:
                write_json(OUTPUT / edition / book / f"{chapter['number']}.json", chapter)
        print(f"{edition.upper()}: {len(books)} books, {sum(map(len, books.values()))} chapters")
    write_json(OUTPUT / "translations.json", metadata)


if __name__ == "__main__":
    main()
