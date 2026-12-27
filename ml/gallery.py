import json
import sys
from pathlib import Path

from evaluate import Contest

ROOT = Path(__file__).resolve().parent.parent


def entry(mix, embedding, **details):
    return dict(**details, mix=[round(float(share), 3) for share in mix], embedding=[round(float(value), 4) for value in embedding])


def stand_in(photo, place, contest):
    return entry(contest.mix[place], contest.embeddings[place], id=photo["id"], species=photo["species"],
                 photo=f"/study/{photo['id']}.jpg", credit=f"{photo['author']}, CC BY 2.0", source=photo["source"])


def main(data):
    contest = Contest(data)
    ids = list(contest.animals.ids)
    photos = json.loads((ROOT / "lib" / "study-photos.json").read_text())
    animals = [stand_in(photo, ids.index(photo["id"]), contest) for photo in photos]
    (ROOT / "public" / "gallery.json").write_text(json.dumps(animals))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
