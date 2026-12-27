import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.model_selection import GroupKFold

WAITS = "waits.csv"
STILL_WAITING = 4
NO_NAME = "no name|unnamed"
ANIMAL = ["Type", "Age", "Breed1", "Breed2", "Gender", "Color1", "Color2", "Color3", "MaturitySize", "FurLength",
          "Vaccinated", "Dewormed", "Sterilized", "Health"]
LISTING = ["Quantity", "Fee", "State", "VideoAmt", "PhotoAmt", "Words", "Named"]
QUESTIONS = {"Age": ["Age"], "Species, age and photo count": ["Type", "Age", "PhotoAmt"], "The animal": ANIMAL,
             "The animal and its listing": ANIMAL + LISTING}


def read(source):
    pets = pd.read_csv(source / "train" / "train.csv")
    named = pets.Name.notna() & ~pets.Name.fillna("").str.contains(NO_NAME, case=False)
    return pets.assign(Words=pets.Description.fillna("").str.split().str.len(), Named=named.astype(int))


def predict_unseen_rescuers(pets, columns, waited):
    chance = np.zeros(len(pets))
    for known, unseen in GroupKFold(5).split(pets, waited, pets.RescuerID):
        model = HistGradientBoostingClassifier(max_iter=200, learning_rate=0.04, max_leaf_nodes=15, min_samples_leaf=40,
                                               l2_regularization=1.0, random_state=0)
        model.fit(pets[columns].iloc[known], waited[known])
        chance[unseen] = model.predict_proba(pets[columns].iloc[unseen])[:, 1]
    return chance


def main(source, data):
    pets = read(source)
    waited = (pets.AdoptionSpeed == STILL_WAITING).to_numpy()
    print(f"{waited.mean():.1%} of {len(pets)} listings had no adoption after 100 days")
    for name, columns in QUESTIONS.items():
        chance = predict_unseen_rescuers(pets, columns, waited)
        low, high = np.quantile(chance, [0.2, 0.8])
        print(f"{name:30s} AUC {roc_auc_score(waited, chance):.3f}  average precision {average_precision_score(waited, chance):.3f}"
              f"  waited in top fifth {waited[chance >= high].mean():.1%}, bottom fifth {waited[chance <= low].mean():.1%}")
    pd.DataFrame(dict(PetID=pets.PetID, chance=chance, waited=waited.astype(int))).to_csv(data / WAITS, index=False)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
