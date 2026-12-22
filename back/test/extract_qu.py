import json
import random

def run(data_path, count=500):

    with open(data_path, "r", encoding="utf-8") as f:
        articles = json.load(f)["data"]

    all_questions = []

    for document_id, article in enumerate(articles):
        title = article["title"]

        for paragraph in article.get("paragraphs", []):
            for qa in paragraph.get("qas", []):

                question_text = qa.get("question", "")
                if not question_text:
                    continue

                answers = [a["text"] for a in qa.get("answers", [])]

                if not answers:
                    continue

                all_questions.append({
                    "question": question_text,
                    "title": title,
                    "document_id": str(document_id),
                    "answers": answers
                })

    test_questions = random.sample(
        all_questions,
        min(count, len(all_questions))
    )

    return test_questions
