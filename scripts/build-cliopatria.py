"""Build date-indexed atlas data from Seshat's Cliopatria (CC BY 4.0)."""
import json
from pathlib import Path
from zipfile import ZipFile

OUTPUT = Path("public/data/cliopatria")


def label_point(polygons):
    # Use the widest interior span across sample lines in the largest polygon.
    def extent(poly):
        xs, ys = zip(*poly[0])
        return (max(xs) - min(xs)) * (max(ys) - min(ys))

    polygon = max(polygons, key=extent)
    ys = [p[1] for p in polygon[0]]
    low, high = min(ys), max(ys)
    best = 0
    point = polygon[0][0]
    for i in range(1, 10):
        y = low + (high - low) * i / 10
        edges = sorted(x + (y - a) * (z - x) / (b - a)
                       for ring in polygon
                       for (x, a), (z, b) in zip(ring, ring[1:])
                       if (a > y) != (b > y))
        for left, right in zip(edges[::2], edges[1::2]):
            score = (right - left) * min(i, 10 - i)
            if score > best:
                best = score
                point = [(left + right) / 2, y]
    return point


def records():
    with ZipFile("data/cliopatria/cliopatria.geojson.zip") as archive:
        features = json.loads(archive.read("cliopatria.geojson"))["features"]
    for feature in features:
        p = feature["properties"]
        if p["Type"] != "POLITY":
            continue
        area = feature["geometry"]
        if area["type"] not in ("Polygon", "MultiPolygon"):
            raise ValueError(p["Name"])
        coords = area["coordinates"]
        polygons = [coords] if area["type"] == "Polygon" else coords
        row = dict(name=p["Name"], start=p["FromYear"], end=p["ToYear"],
                   anchor=label_point(polygons), area=area)
        yield row["start"], row["end"], json.dumps(row, separators=(",", ":"))


def partition(rows, start, end):
    # Split busy periods more finely. A single year always needs just one file.
    if start < end and sum(len(data) for _, _, data in rows) > 4000000:
        mid = (start + end) // 2
        yield from partition([r for r in rows if r[0] <= mid], start, mid)
        yield from partition([r for r in rows if r[1] > mid], mid + 1, end)
    else:
        payload = "[" + ",".join(data for _, _, data in rows) + "]"
        (OUTPUT / f"{start}.json").write_text(payload, encoding="utf8")
        yield start


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True, parents=True)
    rows = sorted(records())
    starts = list(partition(rows, -3400, 2024))
    (OUTPUT / "index.json").write_text(json.dumps(starts), encoding="utf8")
    print(f"{len(rows)} polity records in {len(starts)} date ranges")
