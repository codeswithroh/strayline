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
> The animals on the live site come from past PetFinder.my listings in the competition data, so they are not waiting today. Goals follow what each listing says the animal lacked. How full each jar starts is made up, and checkout is simulated.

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
| **Give** | One goal per animal: deworming, vaccination, neutering or spaying, whichever its listing says it lacked. The amounts offered never go over what is left. |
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

These drawings are made by code, which is easier than the real thing. On 1,767 photos from past PetFinder.my listings, a kind of photo it never trained on, the site's ranking scores 67.8%.

### A simulated drawing test

We had no group of people to draw for us, so six separate AI agents drew 48 held-out photos with the same crayons. Each played a different kind of drawer, such as a child or someone who says they can't draw, and none was told what the drawings were for. The pass mark, at least 35% and at least 10 points above the rule, was written down first.

| Method | Right animal in the top 10 |
|---|---|
| Told the true species, plus main colour | 19.3% |
| **Strayline, told nothing** | **48.6%** |
| Strayline, after the person corrects cat or dog | 60.6% |

The lead is 29 points, with a 90% interval of 18 to 41. It passed, but **no person drew any of these**. The agents drew neater lines than people do, and some copied positions from the photo. The drawings are in [`ml/simulated-drawings.json`](ml/simulated-drawings.json) and `ml/gate.py` scores them.

### Who gets shown

In the competition data, 28% of 14,993 listings had no adoption after 100 days. A model that reads only the listing predicts which, tested on rescuers it never saw: AUC 0.751. Of the fifth it rates most at risk, 57.5% did wait that long, against 7.5% of the fifth it rates safest.

The site adds a small push for animals likely to wait. On code-made drawings of 1,767 listings:

| Push | First match had waited past 100 days | Right animal in the top 10 |
|---|---|---|
| None | 23.6% | 68.2% |
| **0.2, used on the site** | **38.7%** | **65.7%** |
| 0.5 | 51.2% | 58.7% |

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Node 22.6 or later is needed. The study page also needs `STUDY_URL` and `STUDY_KEY`, a Supabase table address and its publishable key. Everything else works without them.

The competition photos can't be passed on, so the repository holds them encrypted in `listings.pack`. Without `LISTINGS_KEY` the site uses 60 openly licensed photos from Open Images instead.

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

`photos.py` reads about 3.7 GB of Open Images tables to pick 6,903 photos. Training takes about 7 minutes on four processor cores, with no graphics card. Every run gives a slightly different model, and the live site's did best on the agents' drawings:

| Run | Code-made drawings | Past PetFinder.my listings | Agents' drawings |
|---|---|---|---|
| Live site | 76.9% | 67.8% | 48.6% |
| Second run | 77.1% | not run | 41.1% |
| [Kaggle notebook](https://www.kaggle.com/code/codeswithroh/strayline-finding-a-pet-from-a-bad-drawing) | 75.7% | 68.6% | 39.1% |

All three pass the mark set before the agents drew. Expect about 40% on the agents' drawings from a new model. The whole notebook takes 45 minutes on Kaggle.

To put a new model on the site:

```bash
python ml/export.py data/matcher.pt data/drawings-test.npz
python ml/gallery.py data
```

With the PetFinder.my Adoption Prediction data in `petfinder` and a trained `matcher.pt` copied into `listings`:

```bash
python ml/listings.py petfinder listings
python ml/features.py listings
python ml/drawings.py listings
python ml/waiting.py petfinder listings
python ml/attention.py listings
python ml/showcase.py petfinder listings public/listings
```

The Open Images steps are in [`ml/strayline.ipynb`](ml/strayline.ipynb).

## Running cost

About US$0.39 per 1,000 visitors on Vercel at Singapore prices, or nothing on a static host with free bandwidth. The model runs on the visitor's device, so a drawing costs nothing to read. [How this was measured](docs/costs.md).

## Limits

- It has not been tested on drawings by people, only by code and by AI agents.
- It gets the species wrong on about one in five code-made drawings, which is why the page lets you correct it.
- Matching compares coat, colour and shape. It knows nothing about temperament.
- The listings are from around 2019 and earlier. What made an animal wait then may not hold now.
- Goal sizes are midpoints of one published range of private clinic prices, not quotes. Deworming assumes two tablets at the lower price.
- Nobody has given real money through it, so we make no claim about funds raised.

## Credits

- Past listings and photos from [PetFinder.my Adoption Prediction](https://www.kaggle.com/competitions/petfinder-adoption-prediction), used under the competition rules.
- Clinic prices from [Oyen, 2026](https://www.oyen.my/post/vet-cost-malaysia-2026).
- DeepLab v3 from MediaPipe, Apache 2.0, finds the animal in each listing photo.
- [Open Images](https://storage.googleapis.com/openimages/web/index.html) photos, CC BY 2.0, each credited where it appears and in [`lib/study-photos.json`](lib/study-photos.json).
- [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) drawings by Google, CC BY 4.0.
- EfficientNetV2-B0 weights from Keras Applications, Apache 2.0.
- Pedigree's [Rescue Doodles](https://fidgetlabs.io/work/rescue-doodles) matched children's drawings to adoptable dogs in 2022. Strayline is not the first to try this. It adds cats, giving, and a match that moves while you draw.

## Licence

Code is [MIT](LICENSE). Documentation is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Photos and drawings keep their own licences.
