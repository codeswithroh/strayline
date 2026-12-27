<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-light.svg">
  <img src="brand/logo-dark.svg" alt="Strayline" width="340">
</picture>

**Draw your pet. Meet the animal it looks like. Help pay for one thing it needs.**

[Try it](https://strayline-pets.vercel.app) · [Results](#results) · [Run it](#run-it) · [Train it](#train-it)

![License: MIT](https://img.shields.io/badge/code-MIT-18342f) ![Docs: CC BY 4.0](https://img.shields.io/badge/docs-CC%20BY%204.0-18342f) ![Model: 647 KB](https://img.shields.io/badge/model-647%20KB-ff5b3a)

<img src="docs/images/drawing.gif" alt="A crayon drawing of a black and white cat. The matching photo changes as each line is added." width="760">

</div>

Strayline is a prototype for the PetFinder.my AI Fur Good hackathon. A small model in your browser looks at a crayon drawing, compares it with photos of animals and changes its answer with every line. You then put a few ringgit toward one small goal for the animal you matched, and keep a card with your drawing on it.

> [!NOTE]
> The photos are openly licensed stand-ins from Open Images, not animals waiting for help. The goals are examples and checkout is simulated.

## Contents

- [What it does](#what-it-does)
- [How matching works](#how-matching-works)
- [Results](#results)
- [Run it](#run-it)
- [Train it](#train-it)
- [Running cost](#running-cost)
- [Limits](#limits)
- [Credits](#credits)
- [Licence](#licence)

## What it does

| | |
|---|---|
| **Draw** | Crayons, three line widths, fill, eraser and undo. Works with a finger or a mouse. |
| **Match** | The closest animals update while you draw. If it mistakes your cat for a dog, one tap corrects it. |
| **Give** | One goal per animal, small enough to finish. The amounts offered never go over what is left. |
| **Share** | A card with your drawing, never the animal's photo. |

Drawings on the Draw page stay on your device. Only the [study page](https://strayline-pets.vercel.app/study) saves drawings, and it says so before you start.

## How matching works

```mermaid
flowchart LR
  D[Your drawing] --> S[Crop to the pet, 64 by 64] --> M[Sketch network, in the browser]
  P[Animal photo] --> E[EfficientNetV2-B0, once per photo] --> H[Photo network]
  M --> C{{Closest in a shared space}}
  H --> C
  C --> R[Ranked animals]
```

Two networks learn to put a drawing and its photo in the same place. The sketch network has 324,206 parameters and runs on 164 lines of TypeScript with no machine learning library. Photo positions are worked out ahead of time and shipped with the page.

No public set of crayon drawings paired with pet photos was available to us, so the training drawings are made by code. Half simplify a photo's outline and coat into crayon shapes. The other half take a real person's cat or dog from Quick, Draw! and colour it with the photo's coat.

## Results

Each drawing is ranked against 200 animals. The score is how often the right animal lands in the top 10. None of the 1,303 photos here were used in training.

| Method | Right animal in the top 10 |
|---|---|
| Random | 5.0% |
| Told the true species | 10.0% |
| Told the true species, plus main colour | 21.1% |
| Told the true species, plus colour mix | 34.3% |
| **Strayline, told nothing** | **76.9%** |
| Strayline, after the person corrects cat or dog | 83.0% |

These drawings are made by code, which is easier than the real thing. The test that matters uses at least 30 drawings by people who don't know how matching works. Its pass mark was written down before any were collected, and **it has not been run yet**. `ml/gate.py` runs it.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Node 22.6 or later is needed. The study page also needs `STUDY_URL` and `STUDY_KEY`, a Supabase table address and its publishable key. Everything else works without them.

```bash
npm test
npm run typecheck
```

## Train it

```bash
pip install -r ml/requirements.txt
python ml/photos.py data
python ml/features.py data
python ml/drawings.py data
python ml/train.py data
python ml/evaluate.py data
```

`photos.py` reads about 3.7 GB of Open Images tables to pick 6,903 photos. Training takes about 7 minutes on four processor cores, with no graphics card. A second run from scratch scored 77.1% against the 76.9% above.

To put a new model on the site:

```bash
python ml/export.py data/matcher.pt data/drawings-test.npz
python ml/gallery.py data
```

The same steps are in [`ml/strayline.ipynb`](ml/strayline.ipynb).

## Running cost

About US$0.46 per 1,000 visitors on Vercel at Singapore prices, or nothing on a static host with free bandwidth. The model runs on the visitor's device, so a drawing costs nothing to read. [How this was measured](docs/costs.md).

## Limits

- It has not been tested on drawings by people yet.
- It gets the species wrong on about one in five code-made drawings, which is why the page lets you correct it.
- It compares coat, colour and shape. It knows nothing about age, temperament or need.
- Nobody has given real money through it, so we make no claim about funds raised.

## Credits

- [Open Images](https://storage.googleapis.com/openimages/web/index.html) photos, CC BY 2.0, each credited where it appears and in [`lib/study-photos.json`](lib/study-photos.json).
- [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) drawings by Google, CC BY 4.0.
- EfficientNetV2-B0 weights from Keras Applications, Apache 2.0.
- Pedigree's [Rescue Doodles](https://fidgetlabs.io/work/rescue-doodles) matched children's drawings to adoptable dogs in 2022. Strayline is not the first to try this. It adds cats, giving, and a match that moves while you draw.

## Licence

Code is [MIT](LICENSE). Documentation is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Photos and drawings keep their own licences.
