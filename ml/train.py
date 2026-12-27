import torch
import torch.nn as nn
import torch.nn.functional as F

from palette import CHANNELS, DETAIL_CHANNEL, FUR

EMBEDDING = 96
PHOTO_CHANNELS = 192


def one_hot(grids):
    return F.one_hot(grids.long().clamp(max=DETAIL_CHANNEL), CHANNELS).permute(0, 3, 1, 2).float()


def conv(inputs, outputs, stride=1, groups=1, kernel=3):
    return [nn.Conv2d(inputs, outputs, kernel, stride, kernel // 2, groups=groups, bias=False), nn.BatchNorm2d(outputs), nn.ReLU()]


def separable(inputs, outputs, stride):
    return [*conv(inputs, inputs, stride, inputs), *conv(inputs, outputs, kernel=1)]


class Sketch(nn.Module):
    def __init__(self):
        super().__init__()
        self.features = nn.Sequential(*conv(CHANNELS, 24, 2), *separable(24, 48, 2), *separable(48, 96, 2),
                                      *separable(96, 128, 1), *separable(128, 192, 2))
        summary = 192 * 5 + CHANNELS
        self.embed = nn.Sequential(nn.Linear(summary, 256), nn.ReLU(), nn.Dropout(0.1), nn.Linear(256, EMBEDDING))
        self.species = nn.Linear(summary, 2)

    def forward(self, x):
        shares = x.mean((2, 3))
        fur = shares[:, :len(FUR)]
        shares = torch.cat([fur / (fur.sum(1, keepdim=True) + 1e-4), shares[:, len(FUR):]], 1)
        maps = self.features(x)
        summary = torch.cat([F.adaptive_avg_pool2d(maps, 2).flatten(1), maps.amax((2, 3)), shares], 1)
        return F.normalize(self.embed(summary), dim=1), self.species(summary)


class Photo(nn.Module):
    def __init__(self):
        super().__init__()
        self.places = nn.Sequential(nn.Dropout2d(0.2), nn.Conv2d(PHOTO_CHANNELS, 48, 1), nn.ReLU())
        self.embed = nn.Sequential(nn.Linear(48 * 16 + PHOTO_CHANNELS + len(FUR), 384), nn.ReLU(), nn.Dropout(0.3),
                                   nn.Linear(384, EMBEDDING))

    def forward(self, features, mix):
        whole = F.dropout(features.mean((2, 3)), 0.3, self.training)
        return F.normalize(self.embed(torch.cat([self.places(features).flatten(1), whole, mix.sqrt() * 3], 1)), dim=1)
