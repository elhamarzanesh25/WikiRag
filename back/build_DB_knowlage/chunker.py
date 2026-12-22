"""تکه‌تکه کردن متن برای ساخت parent و child."""

import re

from hazm import sent_tokenize

PH = "§DOT§"
INV = r"[\u200b-\u200f\u202a-\u202e\u2060\ufeff]*"
WORD_ABBR = ["دکتر", "مهندس", "آقای", "خانم", "حضرت", "ص", "ج", "ر.ک", "نک"]
# نقطه‌ای که قبلش یک حرف تکی فارسی است (و قبل از آن حرف، فاصله/ابتدای متن/نقطهٔ مخفف)
SINGLE_LETTER_DOT = re.compile(
    rf"(?<![\u0600-\u06FF\u200c])([\u0600-\u06FF]{INV})\."
)
WORD_ABBR_PATTERN = re.compile(
    r"\b(" + "|".join(map(re.escape, WORD_ABBR)) + r")\."
)
NUM_DOT = re.compile(r"(?<=[\d۰-۹])\.(?=[\d۰-۹])")


def protect(text):
    text = SINGLE_LETTER_DOT.sub(lambda m: m.group(1) + PH, text)
    text = WORD_ABBR_PATTERN.sub(lambda m: m.group(1) + PH, text)
    text = NUM_DOT.sub(PH, text)
    return text


def restore(text):
    return text.replace(PH, ".")


def split_to_chunks(text, max_len):

    text = protect(text)                  # محافظت از مخفف‌ها
    sentences = sent_tokenize(text)       # جمله‌بندی
    sentences = [restore(s) for s in sentences]
    chunks, cur = [], ""
    for s in sentences:
        if len(cur) + len(s) > max_len and cur:
            chunks.append(cur)
            cur = s
        else:
            cur = (cur + " " + s).strip()
    if cur:
        chunks.append(cur)
    return chunks
