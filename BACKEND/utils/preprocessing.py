"""Shared preprocessing utilities for complaint categorizer ML model.

This module provides preprocessing functions and the scikit-learn transformer
PreprocessTransformer needed by joblib when unpickling the saved model pipeline.
"""

from __future__ import annotations

from typing import Iterable, Optional
import re

try:
    import nltk
    from nltk.corpus import stopwords
    from nltk.stem import WordNetLemmatizer

    _NLTK_AVAILABLE = True
except Exception:
    _NLTK_AVAILABLE = False


NEGATION_WORDS = {"no", "nor", "not", "never", "none", "nothing", "neither", "nowhere", "cannot"}

_CONTRACTION_PATTERNS = [
    (re.compile(r"\bwon['']t\b", re.IGNORECASE), "will not"),
    (re.compile(r"\bcan['']t\b", re.IGNORECASE), "can not"),
    (re.compile(r"\bshan['']t\b", re.IGNORECASE), "shall not"),
    (re.compile(r"\bain['']t\b", re.IGNORECASE), "am not"),
    (re.compile(r"n['']t\b", re.IGNORECASE), " not"),
    (re.compile(r"['']re\b", re.IGNORECASE), " are"),
    (re.compile(r"['']s\b", re.IGNORECASE), " is"),
    (re.compile(r"['']d\b", re.IGNORECASE), " would"),
    (re.compile(r"['']ll\b", re.IGNORECASE), " will"),
    (re.compile(r"['']ve\b", re.IGNORECASE), " have"),
    (re.compile(r"['']m\b", re.IGNORECASE), " am"),
]


def _expand_contractions(text: str) -> str:
    expanded = text
    for pattern, replacement in _CONTRACTION_PATTERNS:
        expanded = pattern.sub(replacement, expanded)
    return expanded


def _tokenize(text: str):
    return re.findall(r"\w+", text)


def _load_stopwords(extra_stopwords: Optional[Iterable[str]] = None) -> set[str]:
    stopset = set(extra_stopwords or [])
    if not _NLTK_AVAILABLE:
        return stopset

    try:
        stopset |= set(stopwords.words("english"))
    except Exception:
        try:
            nltk.download("stopwords", quiet=True)
            stopset |= set(stopwords.words("english"))
        except Exception:
            pass

    stopset -= NEGATION_WORDS
    return stopset


def preprocess_text(
    text: str,
    lowercase: bool = True,
    remove_punct: bool = True,
    remove_stopwords: bool = False,
    lemmatize: bool = False,
    extra_stopwords: Optional[Iterable[str]] = None,
) -> str:
    if not isinstance(text, str):
        return ""

    s = _expand_contractions(text)
    if lowercase:
        s = s.lower()

    if remove_punct:
        tokens = _tokenize(s)
    else:
        tokens = s.split()

    if remove_stopwords:
        stopset = _load_stopwords(extra_stopwords)
        if stopset:
            tokens = [token for token in tokens if token not in stopset]

    if lemmatize and _NLTK_AVAILABLE:
        try:
            lemmatizer = WordNetLemmatizer()
            tokens = [lemmatizer.lemmatize(token) for token in tokens]
        except Exception:
            pass

    return " ".join(tokens)


class TextPreprocessor:
    def __init__(
        self,
        lowercase: bool = True,
        remove_punct: bool = True,
        remove_stopwords: bool = False,
        lemmatize: bool = False,
        extra_stopwords: Optional[Iterable[str]] = None,
    ):
        self.lowercase = lowercase
        self.remove_punct = remove_punct
        self.remove_stopwords = remove_stopwords
        self.lemmatize = lemmatize
        self.extra_stopwords = set(extra_stopwords or [])

    def preprocess(self, text: str) -> str:
        return preprocess_text(
            text,
            lowercase=self.lowercase,
            remove_punct=self.remove_punct,
            remove_stopwords=self.remove_stopwords,
            lemmatize=self.lemmatize,
            extra_stopwords=self.extra_stopwords,
        )


class PreprocessTransformer:
    """scikit-learn transformer wrapping TextPreprocessor for joblib pipeline."""

    def __init__(
        self,
        lowercase: bool = True,
        remove_punct: bool = True,
        remove_stopwords: bool = False,
        lemmatize: bool = False,
        extra_stopwords: Optional[Iterable[str]] = None,
    ):
        self.lowercase = lowercase
        self.remove_punct = remove_punct
        self.remove_stopwords = remove_stopwords
        self.lemmatize = lemmatize
        self.extra_stopwords = extra_stopwords
        self._processor = None

    def _get_processor(self):
        if self._processor is None:
            self._processor = TextPreprocessor(
                lowercase=self.lowercase,
                remove_punct=self.remove_punct,
                remove_stopwords=self.remove_stopwords,
                lemmatize=self.lemmatize,
                extra_stopwords=self.extra_stopwords,
            )
        return self._processor

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        tp = self._get_processor()
        if hasattr(X, "map"):
            return X.fillna("").map(tp.preprocess).astype(str)
        return [tp.preprocess(x) for x in X]

    def fit_transform(self, X, y=None):
        return self.transform(X)
