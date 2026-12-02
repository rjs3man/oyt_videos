"""For captions.mjs: which word boundaries fall inside a noun phrase ("the weird | thing" must not be split).

stdin:  JSON list of strings (one per scene, words separated by single spaces)
stdout: JSON list of lists of booleans; [i][k] is true when the boundary after word k of text i
        is inside a noun phrase.
Uses spaCy's small English model (MIT).
"""
import json
import sys

import spacy

nlp = spacy.load("en_core_web_sm")
out = []
for text in json.load(sys.stdin):
    doc = nlp(text)
    chunks = [(c.start_char, c.end_char) for c in doc.noun_chunks]
    words = text.split(" ")
    flags, pos = [], 0
    for w in words[:-1]:
        pos += len(w)  # the space after this word is at index `pos`
        flags.append(any(a < pos < b for a, b in chunks))
        pos += 1
    out.append(flags)
json.dump(out, sys.stdout)
