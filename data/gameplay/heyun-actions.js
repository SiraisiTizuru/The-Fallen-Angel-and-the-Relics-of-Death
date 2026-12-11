'use strict';

// Keyframes are measured from input at 60 Hz. Atlas groups use the same order.
globalThis.HeyunDaggerForms = [
  { group: 'dagger', name: '贴步斜切' },
  { group: 'dagger-thrust', name: '进步直刺' },
  { group: 'dagger-rise', name: '沉身上挑' },
  { group: 'dagger-drop', name: '反握下切' },
];
globalThis.HeyunActions = {
  "basic":  { "effect": 10, "end": 22, "group": "dagger", "column": 0, "keys": [0, 3, 4, 7, 10, 12, 15, 18] },
  "sweep":  { "effect": 10, "end": 40, "group": "blade", "column": 4,  "keys": [0, 10, 17, 27] },
  "blade":  { "effect": 14, "end": 32, "group": "blade", "column": 8,  "keys": [0, 9, 14, 22] },
  "seam":   { "effect": 12, "end": 28, "group": "blade", "column": 12, "keys": [0, 7, 12, 19] },
  "blink":  { "effect": 6,  "end": 17, "group": "fold",  "column": 0,  "keys": [0, 4, 6, 11] },
  "return": { "effect": 4,  "end": 14, "group": "fold",  "column": 4,  "keys": [0, 4, 9] },
  "swap":   { "effect": 9,  "end": 25, "group": "fold",  "column": 7,  "keys": [0, 5, 9, 16] },
  "seal":   { "effect": 24, "end": 48, "group": "cast",  "column": 0,  "keys": [0, 12, 24, 36] },
  "hurt":   { "effect": 0,  "end": 11, "group": "cast",  "column": 4,  "keys": [0, 4, 8] },
  "fall":   { "effect": 0,  "end": 28, "group": "cast",  "column": 7,  "keys": [0, 7, 15, 23] },
  "heal":   { "effect": 10, "end": 27, "group": "cast",  "column": 11, "keys": [0, 10, 17] }
};
