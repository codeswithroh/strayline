import json
import sys
from pathlib import Path

from evaluate import Contest

ROOT = Path(__file__).resolve().parent.parent


def listing(photo, place, contest):
    return dict(id=photo["id"], species=photo["species"], photo=f"/study/{photo['id']}.jpg", credit=photo["author"], source=photo["source"],
                mix=[round(float(share), 3) for share in contest.mix[place]],
                embedding=[round(float(value), 4) for value in contest.embeddings[place]])


def main(data):
    contest = Contest(data)
    ids = list(contest.animals.ids)
    photos = json.loads((ROOT / "lib" / "study-photos.json").read_text())
    animals = [listing(photo, ids.index(photo["id"]), contest) for photo in photos]
    (ROOT / "public" / "gallery.json").write_text(json.dumps(animals))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
